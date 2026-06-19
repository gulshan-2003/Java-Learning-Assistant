package com.springmentor.service;

import com.springmentor.dto.CompileRequest;
import com.springmentor.dto.CompileResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.concurrent.TimeUnit;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class CompilerService {

    private static final Logger logger = LoggerFactory.getLogger(CompilerService.class);
    private static final String BASE_TEMP_DIR = "backend/temp/sandbox";

    public CompileResponse compileAndRun(CompileRequest request) {
        String code = request.getCode();
        String className = findClassName(code);
        
        Path sandboxDir = null;
        try {
            // Ensure base sandbox directory exists inside workspace
            Path baseDir = Paths.get(BASE_TEMP_DIR);
            if (!Files.exists(baseDir)) {
                Files.createDirectories(baseDir);
            }

            // Create temporary isolated directory for compilation
            sandboxDir = Files.createTempDirectory(baseDir, "run_");
            Path sourceFile = sandboxDir.resolve(className + ".java");
            Files.writeString(sourceFile, code, StandardCharsets.UTF_8);

            // 1. Compile the code using javac
            ProcessBuilder compileBuilder = new ProcessBuilder("javac", sourceFile.getFileName().toString());
            compileBuilder.directory(sandboxDir.toFile());
            compileBuilder.redirectErrorStream(true);
            Process compileProcess = compileBuilder.start();
            
            String compileOutput = readStream(compileProcess.getInputStream());
            boolean compileCompleted = compileProcess.waitFor(5, TimeUnit.SECONDS);

            if (!compileCompleted || compileProcess.exitValue() != 0) {
                return CompileResponse.builder()
                        .success(false)
                        .output("")
                        .compilationError(compileOutput.isEmpty() ? "Compilation timed out or failed." : compileOutput)
                        .isTimeout(!compileCompleted)
                        .exitCode(compileProcess.exitValue())
                        .build();
            }

            // 2. Execute compiled java bytecode
            ProcessBuilder runBuilder = new ProcessBuilder("java", className);
            runBuilder.directory(sandboxDir.toFile());
            runBuilder.redirectErrorStream(true);
            Process runProcess = runBuilder.start();

            // Read output in a separate check to prevent deadlock if buffer fills up
            StringBuilder outputBuilder = new StringBuilder();
            try (BufferedReader reader = new BufferedReader(new InputStreamReader(runProcess.getInputStream(), StandardCharsets.UTF_8))) {
                char[] buffer = new char[1024];
                int bytesRead;
                long startTime = System.currentTimeMillis();
                
                // Read until stream ends or we exceed 2-second timeout
                while (reader.ready() || (System.currentTimeMillis() - startTime < 2000)) {
                    if (reader.ready()) {
                        bytesRead = reader.read(buffer);
                        if (bytesRead == -1) break;
                        outputBuilder.append(buffer, 0, bytesRead);
                    } else {
                        Thread.sleep(50); // small sleep to yield cpu
                    }
                }
            }

            boolean runCompleted = runProcess.waitFor(2, TimeUnit.SECONDS);
            if (!runCompleted) {
                runProcess.destroyForcibly();
                return CompileResponse.builder()
                        .success(false)
                        .output(outputBuilder.toString() + "\n[Execution Terminated: Timeout (2 seconds) exceeded]")
                        .compilationError("")
                        .isTimeout(true)
                        .exitCode(-1)
                        .build();
            }

            return CompileResponse.builder()
                    .success(true)
                    .output(outputBuilder.toString())
                    .compilationError("")
                    .isTimeout(false)
                    .exitCode(runProcess.exitValue())
                    .build();

        } catch (Exception e) {
            logger.error("Compiler sandbox runtime error", e);
            return CompileResponse.builder()
                    .success(false)
                    .output("")
                    .compilationError("Sandbox Error: " + e.getMessage())
                    .isTimeout(false)
                    .exitCode(-1)
                    .build();
        } finally {
            // Cleanup directories
            if (sandboxDir != null) {
                deleteDir(sandboxDir.toFile());
            }
        }
    }

    private String findClassName(String code) {
        Pattern pattern = Pattern.compile("public\\s+class\\s+(\\w+)");
        Matcher matcher = pattern.matcher(code);
        if (matcher.find()) {
            return matcher.group(1);
        }
        return "Main";
    }

    private String readStream(InputStream is) throws IOException {
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(is, StandardCharsets.UTF_8))) {
            StringBuilder sb = new StringBuilder();
            String line;
            while ((line = reader.readLine()) != null) {
                sb.append(line).append("\n");
            }
            return sb.toString().trim();
        }
    }

    private void deleteDir(File file) {
        File[] contents = file.listFiles();
        if (contents != null) {
            for (File f : contents) {
                deleteDir(f);
            }
        }
        file.delete();
    }
}

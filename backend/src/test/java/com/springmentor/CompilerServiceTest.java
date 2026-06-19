package com.springmentor;

import com.springmentor.dto.CompileRequest;
import com.springmentor.dto.CompileResponse;
import com.springmentor.service.CompilerService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
public class CompilerServiceTest {

    @Autowired
    private CompilerService compilerService;

    @Test
    public void testSuccessfulCompilation() {
        String validCode = 
            "public class HelloWorld {\n" +
            "    public static void main(String[] args) {\n" +
            "        System.out.println(\"Test Run Successful\");\n" +
            "    }\n" +
            "}\n";

        CompileRequest request = CompileRequest.builder()
                .code(validCode)
                .className("HelloWorld")
                .build();

        CompileResponse response = compilerService.compileAndRun(request);

        assertNotNull(response);
        assertTrue(response.getSuccess());
        assertTrue(response.getOutput().contains("Test Run Successful"));
        assertTrue(response.getCompilationError().isEmpty());
    }

    @Test
    public void testCompilationFailure() {
        String invalidCode = 
            "public class ErrorClass {\n" +
            "    public static void main(String[] args) {\n" +
            "        System.out.println(\"Missing semicolon\")\n" + // Syntax error: missing semicolon
            "    }\n" +
            "}\n";

        CompileRequest request = CompileRequest.builder()
                .code(invalidCode)
                .className("ErrorClass")
                .build();

        CompileResponse response = compilerService.compileAndRun(request);

        assertNotNull(response);
        assertFalse(response.getSuccess());
        assertFalse(response.getCompilationError().isEmpty());
    }

    @Test
    public void testExecutionTimeout() {
        String infiniteLoopCode = 
            "public class InfiniteLoop {\n" +
            "    public static void main(String[] args) {\n" +
            "        while(true) {\n" +
            "            // loop forever\n" +
            "        }\n" +
            "    }\n" +
            "}\n";

        CompileRequest request = CompileRequest.builder()
                .code(infiniteLoopCode)
                .className("InfiniteLoop")
                .build();

        CompileResponse response = compilerService.compileAndRun(request);

        assertNotNull(response);
        assertFalse(response.getSuccess());
        assertTrue(response.getIsTimeout());
        assertTrue(response.getOutput().contains("Timeout"));
    }
}

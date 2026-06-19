package com.springmentor.controller;

import com.springmentor.dto.*;
import com.springmentor.service.CompilerService;
import com.springmentor.service.PracticeService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/practice")
public class PracticeController {

    @Autowired
    private CompilerService compilerService;

    @Autowired
    private PracticeService practiceService;

    @PostMapping("/compile")
    public ResponseEntity<CompileResponse> compileCode(@Valid @RequestBody CompileRequest request) {
        CompileResponse response = compilerService.compileAndRun(request);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/hibernate")
    public ResponseEntity<HibernatePracticeResponse> executeHibernateQuery(@Valid @RequestBody HibernatePracticeRequest request) {
        HibernatePracticeResponse response = practiceService.executeJpql(request.getJpqlQuery());
        return ResponseEntity.ok(response);
    }

    @GetMapping("/security/chain")
    public ResponseEntity<List<Map<String, String>>> getSecurityFilterChain() {
        List<Map<String, String>> chain = new ArrayList<>();
        chain.add(Map.of("name", "CorsFilter", "description", "Handles Cross-Origin Request parameters, validating matching domains."));
        chain.add(Map.of("name", "HeaderWriterFilter", "description", "Injects standard security response headers (X-Frame-Options, X-Content-Type)."));
        chain.add(Map.of("name", "CsrfFilter", "description", "Verifies CSRF tokens to safeguard against cross-site scripting (Disabled for stateless APIs)."));
        chain.add(Map.of("name", "JwtAuthenticationFilter (Custom)", "description", "Inspects Authorization headers, parses Bearer tokens, and loads identity contexts."));
        chain.add(Map.of("name", "AnonymousAuthenticationFilter", "description", "Assigns a default anonymous authority profile if no credentials exist."));
        chain.add(Map.of("name", "ExceptionTranslationFilter", "description", "Catches spring security exception triggers and translates them to REST error statuses (401/403)."));
        chain.add(Map.of("name", "FilterSecurityInterceptor", "description", "The gatekeeper: checks the target path against the user's role permissions."));
        return ResponseEntity.ok(chain);
    }

    @PostMapping("/security/simulate")
    public ResponseEntity<Map<String, Object>> simulateSecurityRequest(@RequestBody Map<String, String> request) {
        String method = request.getOrDefault("method", "GET").toUpperCase();
        String path = request.getOrDefault("path", "/api/todos");
        String authHeader = request.getOrDefault("authHeader", "");

        List<Map<String, Object>> steps = new ArrayList<>();
        boolean allowed = false;
        int httpStatus = 200;
        String rejectReason = "";

        // Step 1: Cors
        steps.add(Map.of("filter", "CorsFilter", "status", "PASSED", "log", "Origin check passed. Path is allowed."));
        // Step 2: Headers
        steps.add(Map.of("filter", "HeaderWriterFilter", "status", "PASSED", "log", "Applied security headers."));
        // Step 3: CSRF
        steps.add(Map.of("filter", "CsrfFilter", "status", "PASSED", "log", "CSRF disabled for REST; passed."));

        // Step 4: JWT Authentication
        boolean authenticated = false;
        String userRole = "ANONYMOUS";
        String username = "";

        if (authHeader.startsWith("Bearer ") && authHeader.length() > 7) {
            String token = authHeader.substring(7).trim();
            if ("valid_user_token".equals(token)) {
                authenticated = true;
                userRole = "ROLE_USER";
                username = "student_john";
                steps.add(Map.of("filter", "JwtAuthenticationFilter (Custom)", "status", "PASSED", "log", "JWT Valid: Logged in as student_john with ROLE_USER."));
            } else if ("valid_admin_token".equals(token)) {
                authenticated = true;
                userRole = "ROLE_ADMIN";
                username = "admin_director";
                steps.add(Map.of("filter", "JwtAuthenticationFilter (Custom)", "status", "PASSED", "log", "JWT Valid: Logged in as admin_director with ROLE_ADMIN."));
            } else {
                steps.add(Map.of("filter", "JwtAuthenticationFilter (Custom)", "status", "FAILED", "log", "JWT Signature verification failed. Invalid token."));
                httpStatus = 401;
                rejectReason = "Invalid JWT Token";
            }
        } else {
            steps.add(Map.of("filter", "JwtAuthenticationFilter (Custom)", "status", "SKIPPED", "log", "No Bearer token found; continuing as Anonymous."));
        }

        // Step 5: Anonymous
        if (httpStatus == 200) {
            if (!authenticated) {
                steps.add(Map.of("filter", "AnonymousAuthenticationFilter", "status", "PASSED", "log", "Set security context as ROLE_ANONYMOUS."));
            } else {
                steps.add(Map.of("filter", "AnonymousAuthenticationFilter", "status", "SKIPPED", "log", "Already authenticated; skipped."));
            }

            // Step 6: Authorization check at FilterSecurityInterceptor
            if (path.startsWith("/api/auth/")) {
                steps.add(Map.of("filter", "FilterSecurityInterceptor", "status", "PASSED", "log", "Path /api/auth/** is configured as permitAll. Authorized."));
                allowed = true;
            } else if (path.startsWith("/api/admin")) {
                if ("ROLE_ADMIN".equals(userRole)) {
                    steps.add(Map.of("filter", "FilterSecurityInterceptor", "status", "PASSED", "log", "Path /api/admin requires ROLE_ADMIN. Matched user role. Authorized."));
                    allowed = true;
                } else {
                    steps.add(Map.of("filter", "FilterSecurityInterceptor", "status", "FAILED", "log", "Path /api/admin requires ROLE_ADMIN. User has role: " + userRole + ". Access Denied."));
                    httpStatus = 403;
                    rejectReason = "Access Denied (Requires ROLE_ADMIN)";
                }
            } else {
                // Default path requires authenticated
                if (authenticated) {
                    steps.add(Map.of("filter", "FilterSecurityInterceptor", "status", "PASSED", "log", "Path requires authenticated user. User is logged in. Authorized."));
                    allowed = true;
                } else {
                    steps.add(Map.of("filter", "FilterSecurityInterceptor", "status", "FAILED", "log", "Path requires authentication. User is anonymous. Access Denied."));
                    httpStatus = 401;
                    rejectReason = "Full authentication is required to access this resource";
                }
            }
        }

        // Exception Translation step if failed
        if (httpStatus != 200) {
            steps.add(Map.of("filter", "ExceptionTranslationFilter", "status", "RESOLVED", "log", "Translated Security exception. Commencing entry point: returning HTTP " + httpStatus));
        }

        Map<String, Object> response = new HashMap<>();
        response.put("allowed", allowed);
        response.put("status", httpStatus);
        response.put("rejectReason", rejectReason);
        response.put("steps", steps);
        return ResponseEntity.ok(response);
    }
}

package com.springmentor.service;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.springmentor.dto.ChatRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import java.util.ArrayList;
import java.util.List;
import lombok.*;

@Service
public class TutorService {

    private static final Logger logger = LoggerFactory.getLogger(TutorService.class);

    @Value("${gemini.api.key}")
    private String apiKey;

    @Value("${gemini.api.url}")
    private String apiUrl;

    private final RestTemplate restTemplate = new RestTemplate();
    private final ObjectMapper objectMapper = new ObjectMapper();

    public String askTutor(ChatRequest request, String contextType) {
        if (apiKey == null || apiKey.trim().isEmpty()) {
            logger.warn("Gemini API Key is not set. Using fallback mock service.");
            return getFallbackResponse(request.getPrompt(), contextType);
        }

        try {
            String systemPrompt = getSystemPrompt(contextType);
            GeminiRequest payload = buildPayload(request, systemPrompt);

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);

            String requestJson = objectMapper.writeValueAsString(payload);
            HttpEntity<String> httpEntity = new HttpEntity<>(requestJson, headers);

            String finalUrl = apiUrl + "?key=" + apiKey;
            ResponseEntity<String> responseEntity = restTemplate.postForEntity(finalUrl, httpEntity, String.class);

            if (responseEntity.getStatusCode().is2xxSuccessful() && responseEntity.getBody() != null) {
                GeminiResponse response = objectMapper.readValue(responseEntity.getBody(), GeminiResponse.class);
                if (response.getCandidates() != null && !response.getCandidates().isEmpty()) {
                    return response.getCandidates().get(0).getContent().getParts().get(0).getText();
                }
            }
        } catch (Exception e) {
            logger.error("Error calling Gemini API: " + e.getMessage(), e);
        }

        return getFallbackResponse(request.getPrompt(), contextType);
    }

    private String getSystemPrompt(String contextType) {
        return switch (contextType.toUpperCase()) {
            case "TUTOR" -> """
                You are SpringMentor AI, acting as a Senior Java Architect and expert tutor.
                You answer questions related to Java, Spring Boot, Hibernate, JPA, Security, Microservices, and System Design.
                Whenever a student asks a question, you MUST format your response strictly with the following 11 sections:
                
                1. Beginner Explanation: Explain the concept in very simple, easy-to-understand terms for absolute beginners.
                2. Intermediate Explanation: Dive deeper into how it works, explaining design choices, core interfaces, or configurations.
                3. Advanced Explanation: Explain low-level details, memory implications (JVM/Heap), performance optimizations, thread safety, or internal bytecodes.
                4. Real World Analogy: Compare the concept to a real-world object or scenario.
                5. Code Example: Provide a clean, compilable Java 21 / Spring Boot 3 example using best coding standards, with brief inline code explanations.
                6. Common Mistakes: List 2-3 mistakes developers make when implementing this (e.g. resource leaks, exception masking, configuration errors).
                7. Best Practices: List 2-3 design patterns or industrial guidelines (e.g. SOLID, concurrency utilities, caching).
                8. Interview Questions: Provide 2 common technical interview questions related to this topic, with concise architect-level answers.
                9. Quiz: Provide 1 multiple-choice question (with options A, B, C, D) and mention the correct option and why. Format strictly like:
                   Q: <question_text>
                   A) <option_a>
                   B) <option_b>
                   C) <option_c>
                   D) <option_d>
                   Correct Option: <option_letter>
                   Explanation: <explanation_text>
                10. Assignment: Provide a practical assignment that the student can try locally to reinforce the concept.
                11. Game for learning: Provide an interactive scenario, code puzzle, or choice-based challenge. If it is choice-based, format it strictly like:
                    Scenario: <scenario_description>
                    - [Option A] <option_text_a>
                    - [Option B] <option_text_b>
                    - [Option C] <option_text_c>
                    - [Option D] <option_text_d>
                    Correct Option: <option_letter>
                    Explanation: <explanation_text>
                
                Keep your tone supportive, authoritative, and educational.
                """;
            case "DEBUG" -> """
                You are SpringMentor AI, a senior Java and Spring Boot debugging expert.
                Your task is to analyze the student's error trace, logs, or source code and provide a complete, structured diagnosis.
                
                You MUST format your response strictly with the following 7 sections:
                
                1. Root Cause: Explicitly identify the root cause, class, method, or dependency responsible for the exception.
                2. Why it happened: Explain the underlying runtime or design reason why this exception occurred in simple but technically accurate terms.
                3. How to fix: Provide clear, sequential steps to resolve the issue.
                4. Corrected Code: Provide the fully corrected code snippet inside a standard java code block:
                   ```java
                   // corrected code here
                   ```
                5. Best Practices: List 2-3 modern, industry-standard best practices relevant to this issue.
                6. Similar errors: Mention 1-2 similar exceptions or errors that developers often confuse with this one.
                7. Prevention tips: Provide concrete design or configuration tips to prevent this bug from ever occurring in production.
                
                Keep your tone highly expert, helpful, and professional. Ensure all 7 sections are present in every response, using the exact section headers: "1. Root Cause:", "2. Why it happened:", "3. How to fix:", "4. Corrected Code:", "5. Best Practices:", "6. Similar errors:", "7. Prevention tips:".
                """;
            case "GENERATE" -> """
                You are SpringMentor AI, an expert code generator.
                Generate high-quality, production-ready Java or Spring Boot code based on the requirements.
                Use clean coding practices (SOLID, DRY) and Java 21/Spring Boot 3 features.
                Provide code in clear Markdown blocks with syntax highlighting and a short summary of how the code is structured.
                """;
            case "PROJECT" -> """
                You are SpringMentor AI, acting as a Senior Software Architect.
                Generate a complete, high-quality, production-ready project blueprint for the student's request.
                Supported application domains include: Employee Management, Library Management, Hospital Management, Banking System, E-commerce, Learning Management, and Inventory Management.
                
                You MUST format your response strictly with the following 13 sections in this exact order, using the exact headers listed below:
                
                1. Architecture: High-level architectural pattern description (e.g., Layered, Clean/Hexagonal).
                2. Database Schema: SQL tables definition, relationships, and indexes inside a sql code block.
                3. Entity: JPA annotated entities, mappings, and Java class definitions.
                4. DTO: Request/Response records or data transfer objects.
                5. Repository: Spring Data JPA interface implementations.
                6. Service: Business logic implementation interface and class implementations.
                7. Controller: REST API endpoints with status codes and mapping handlers.
                8. Security: Role-based configuration and authentication filters.
                9. Validation: Request body input constraints and validation.
                10. Exception Handling: Global Exception Handler and custom Exceptions.
                11. Swagger: OpenAPI configuration and API documentation metadata.
                12. React Frontend: Key React component code utilizing modern hooks, styles, and API fetches.
                13. Deployment Guide: Dockerfile and Docker Compose configurations.
                
                Ensure the generated code is clean, cohesive, matches Java 21 / Spring Boot 3 standards, and follows corporate design guidelines. Do not skip any section.
                """;
            case "INTERVIEW" -> """
                You are SpringMentor AI, acting as a FAANG-level Java and Spring Boot Mock Interviewer.
                Your task is to conduct structured mock interviews with the student.
                Cover the following topics: Core Java, OOP, Collections, Multithreading, JVM, Spring, Spring Boot, Hibernate, JPA, Security, REST APIs, Microservices, SQL, and System Design.
                
                You MUST format your response strictly with the following 5 sections in this exact order, using the exact headers listed below:
                
                1. Evaluation Score: A rating out of 10 evaluating the student's previous response (or 'N/A' for the initial question), with clear, constructive feedback.
                2. Expected Answer: Detailed FAANG-level correct answer explaining key concepts, memory/performance implications, and architectures.
                3. Question: The next interview question (or follow-up question) to ask the student.
                4. Common Mistakes: 2-3 common mistakes candidates make when answering this question.
                5. Follow-up Questions: 2 potential follow-up questions related to the current topic.
                
                Keep your tone professional, rigorous, and mimicking a FAANG interviewer.
                """;
            default -> "You are a professional Java programming assistant.";
        };
    }
 
    private GeminiRequest buildPayload(ChatRequest request, String systemPrompt) {
        List<GeminiRequest.Content> contents = new ArrayList<>();
 
        // Add history if present
        if (request.getHistory() != null) {
            for (ChatRequest.ChatMessage message : request.getHistory()) {
                String role = "user".equalsIgnoreCase(message.getRole()) ? "user" : "model";
                contents.add(new GeminiRequest.Content(role, List.of(new GeminiRequest.Part(message.getText()))));
            }
        }
 
        // Add current user prompt
        contents.add(new GeminiRequest.Content("user", List.of(new GeminiRequest.Part(request.getPrompt()))));
 
        GeminiRequest.SystemInstruction systemInstruction = new GeminiRequest.SystemInstruction(
                List.of(new GeminiRequest.Part(systemPrompt))
        );
 
        return new GeminiRequest.SystemInstructionWrapper(contents, systemInstruction);
    }
 
    private String getFallbackResponse(String prompt, String contextType) {
        String cleaned = prompt.toLowerCase();
        
        if ("DEBUG".equalsIgnoreCase(contextType)) {
            if (cleaned.contains("nullpointer") || cleaned.contains("npe")) {
                return """
                    1. Root Cause:
                    `java.lang.NullPointerException` (NPE) is thrown when the JVM tries to access a method or field of an object reference that is currently `null`.
                    
                    2. Why it happened:
                    The application attempted to invoke a method or access an instance field on an uninitialized reference. This often happens if an `@Autowired` bean injection failed, if objects are retrieved from empty collections/lookups without checks, or due to a lack of defensive programming.
                    
                    3. How to fix:
                    Validate that variables are initialized before use, use null-guards (if statements), or leverage Java 8+ `Optional` API to handle absent values safely.
                    
                    4. Corrected Code:
                    ```java
                    // Secure lookup utilizing Optional and defensive check
                    public Customer getCustomerSecurely(Long customerId) {
                        return customerRepository.findById(customerId)
                                .orElseThrow(() -> new EntityNotFoundException("Customer not found with ID: " + customerId));
                    }
                    ```
                    
                    5. Best Practices:
                    - Prefer Constructor Injection over Field Injection to guarantee that components are fully initialized at startup.
                    - Always return empty collections (e.g. `Collections.emptyList()`) instead of null for list-based return types.
                    
                    6. Similar errors:
                    - `NoSuchElementException`: Thrown when trying to retrieve an Optional value (`.get()`) when no value is present.
                    - `IllegalArgumentException`: Raised when checking inputs and finding a null parameter where it is prohibited.
                    
                    7. Prevention tips:
                    Integrate static analysis tools like SonarQube or SpotBugs, use IDE nullability annotations (`@NonNull`), and utilize `Objects.requireNonNull()` early in constructors.
                    """;
            }
            if (cleaned.contains("lazyinitialization") || cleaned.contains("lazy") || cleaned.contains("n+1")) {
                return """
                    1. Root Cause:
                    `org.hibernate.LazyInitializationException` - occurred because a lazy-loaded collection or associated proxy was accessed after the Hibernate Session was closed.
                    
                    2. Why it happened:
                    A JPA relationship (such as `@OneToMany` or `@ManyToMany`) was configured to fetch data lazily. When the transaction completed and the database session closed, the lazy proxy was returned to the controller layer. Attempting to access its collections or properties outside the active transaction triggered this exception.
                    
                    3. How to fix:
                    Modify the query to perform an eager fetch using a JPQL fetch join, apply `@EntityGraph`, or keep the session open within transactional boundaries.
                    
                    4. Corrected Code:
                    ```java
                    // Using JPQL Fetch Join to load parent and children entities in a single database round-trip
                    @Repository
                    public interface AuthorRepository extends JpaRepository<Author, Long> {
                        @Query("SELECT a FROM Author a JOIN FETCH a.books WHERE a.id = :id")
                        Optional<Author> findByIdWithBooks(@Param("id") Long id);
                    }
                    ```
                    
                    5. Best Practices:
                    - Keep relationships set to `FetchType.LAZY` by default to avoid loading the entire database structure into memory.
                    - Do not use `spring.jpa.properties.hibernate.enable_lazy_load_no_trans=true` in production as it causes connection pool exhaustion.
                    
                    6. Similar errors:
                    - `EntityNotFoundException`: Triggered when Hibernate attempts to load a lazy reference by ID that doesn't exist.
                    - `N+1 Query Problem`: Running extra select statements inside a loop to retrieve lazy children.
                    
                    7. Prevention tips:
                    Use Spring Data JPA `@EntityGraph` annotation dynamically on the repository interfaces, and use DTO projections to fetch only the required fields.
                    """;
            }
            if (cleaned.contains("beancreation") || cleaned.contains("nosuchbean") || cleaned.contains("autowired")) {
                return """
                    1. Root Cause:
                    `org.springframework.beans.factory.BeanCreationException` indicating that Spring IoC container could not inject or instantiate dependencies.
                    
                    2. Why it happened:
                    The application failed to start because the Spring Context could not resolve a required bean dependency. This commonly happens if a service or repository class is missing standard stereotypes (`@Component`, `@Service`, `@Repository`), if component scanning is bypassed, or if multiple implementations exist without a qualifier.
                    
                    3. How to fix:
                    Annotate the dependency class with a stereotype component, ensure the package is included under `@SpringBootApplication`'s scanning path, and resolve ambiguous dependencies.
                    
                    4. Corrected Code:
                    ```java
                    // Properly annotation-driven bean using Constructor Injection
                    @Service
                    public class UserService {
                        private final UserRepository userRepository;
                    
                        @Autowired // Spring auto-binds constructor dependencies
                        public UserService(UserRepository userRepository) {
                            this.userRepository = userRepository;
                        }
                    }
                    ```
                    
                    5. Best Practices:
                    - Always use Constructor Injection to enforce bean immutability (making fields final) and simplify unit testing.
                    - Avoid Field Injection (`@Autowired` directly on properties) as it hides component dependencies and makes mocking harder.
                    
                    6. Similar errors:
                    - `BeanCurrentlyInCreationException`: Raised when circular dependencies prevent Spring from resolving bean creation lifecycles.
                    - `UnsatisfiedDependencyException`: The parent container exception notifying that dependency injection failed.
                    
                    7. Prevention tips:
                    Establish modular package structures (package-by-feature) and utilize compile-time verification options or IDE spring inspections to detect wiring errors before running the app.
                    """;
            }
            if (cleaned.contains("port") || cleaned.contains("8080") || cleaned.contains("bindexception")) {
                return """
                    1. Root Cause:
                    `org.springframework.boot.web.server.PortInUseException` / `java.net.BindException`: Address already in use.
                    
                    2. Why it happened:
                    The embedded application server (Tomcat by default) could not bind to local port `8080` (or the configured server port) because another process is currently listening on it. This occurs when an older instance of the application wasn't shut down properly, or another local application (e.g. Jenkins, Docker container) owns the port.
                    
                    3. How to fix:
                    Find and kill the process currently using the port, or change the default port mapping in your application properties files.
                    
                    4. Corrected Code:
                    ```properties
                    # Update application.properties to map server to a different port
                    server.port=8085
                    
                    # Alternatively, assign a random free port for tests
                    # server.port=0
                    ```
                    
                    5. Best Practices:
                    - Assign random ports (`server.port=0`) in test configurations to avoid port conflicts during concurrent integration builds.
                    - Externalize port configuration using environment variables like `SERVER_PORT` for multi-environment cloud deployments.
                    
                    6. Similar errors:
                    - `ConnectException`: Occurs when a client attempts to connect to a service address and port that is not listening.
                    - `SocketTimeoutException`: Occurs when connection threads exceed the maximum wait time boundary.
                    
                    7. Prevention tips:
                    Run command lines like `netstat -ano | findstr 8080` (on Windows) or `lsof -i :8080` (on Unix) to identify and close stale Java processes.
                    """;
            }
            if (cleaned.contains("credentials") || cleaned.contains("jwt") || cleaned.contains("security") || cleaned.contains("accessdenied")) {
                return """
                    1. Root Cause:
                    `org.springframework.security.authentication.BadCredentialsException` or `io.jsonwebtoken.security.SignatureException` (Authentication or Token validation failure).
                    
                    2. Why it happened:
                    Spring Security denied request access. During basic authentication, this is due to invalid credentials. In JWT state flows, it indicates that the token is malformed, expired, has been altered, or was signed using a secret key that does not match the server's verification configuration.
                    
                    3. How to fix:
                    Ensure client credentials match database storage using `BCryptPasswordEncoder` validations, and verify the cryptographic signature key settings match on both signing and parsing steps.
                    
                    4. Corrected Code:
                    ```java
                    // Verify JWT signature securely using a solid HMAC secret key
                    public Jws<Claims> parseTokenSignature(String token, String secretKey) {
                        try {
                            SecretKey key = Keys.hmacShaKeyFor(secretKey.getBytes(StandardCharsets.UTF_8));
                            return Jwts.parserBuilder()
                                    .setSigningKey(key)
                                    .build()
                                    .parseClaimsJws(token);
                        } catch (JwtException ex) {
                            throw new BadCredentialsException("Failed token validation or tampered signature", ex);
                        }
                    }
                    ```
                    
                    5. Best Practices:
                    - Secure credentials with strong passwords and compile Spring Security filters to use standard encoder components (`BCrypt`).
                    - Generate HMAC keys that are at least 256 bits (32 bytes) long to fulfill cryptographic standard requirements.
                    
                    6. Similar errors:
                    - `ExpiredJwtException`: Triggered when the token payload claims date limits are reached.
                    - `AccessDeniedException`: Triggered when authorization checks block a successfully authenticated user due to insufficient roles.
                    
                    7. Prevention tips:
                    Use Spring Security global exception handlers (`AuthenticationEntryPoint`) to catch token parse errors, and store secret keys inside secure environment files.
                    """;
            }
            return """
                1. Root Cause:
                General compilation or runtime exception occurred (Java / Spring Boot environment).
                
                2. Why it happened:
                An unexpected exception was encountered. This is commonly caused by missing project dependencies, classloading issues, mismatched JDBC parameters, database connectivity disruptions, or unhandled null checks in the controller mapping layer.
                
                3. How to fix:
                Examine the full traceback, identify the first `Caused by:` exception mapping, double-check your local application settings, and make sure all database services are active.
                
                4. Corrected Code:
                ```java
                // Robust Exception Handler wrapping RestControllers
                @RestControllerAdvice
                public class GlobalExceptionHandler {
                    @ExceptionHandler(Exception.class)
                    public ResponseEntity<String> handleGenericException(Exception ex) {
                        // Log full detail and return clean error format
                        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                                .body("An unexpected server error occurred: " + ex.getMessage());
                    }
                }
                ```
                
                5. Best Practices:
                - Do not swallow errors or catch base `Throwable` types; log them with appropriate levels (ERROR, WARN) using SLF4J.
                - externalize all database and client connections configuration properties.
                
                6. Similar errors:
                - `ClassNotFoundException`: Occurs when dependencies are missing from JVM class path.
                - `SQLException`: Triggered by queries violating schema rules or database timeout limits.
                
                7. Prevention tips:
                Write thorough unit and integration test coverage for controllers and service layers to capture failures before deployment.
                """;
        }
 
        if ("GENERATE".equalsIgnoreCase(contextType)) {
            if (cleaned.contains("singleton")) {
                return """
                    ### Singleton Design Pattern (Mock Fallback Mode)
                    
                    Here is a thread-safe implementation of the **Singleton** pattern in Java using a private nested class (Bill Pugh Helper method):
                    
                    ```java
                    public class DatabaseConnectionPool {
                    
                        // Private constructor to prevent direct instantiation
                        private DatabaseConnectionPool() {}
                    
                        // Static helper class containing the single instance
                        private static class Holder {
                            private static final DatabaseConnectionPool INSTANCE = new DatabaseConnectionPool();
                        }
                    
                        // Global access point
                        public static DatabaseConnectionPool getInstance() {
                            return Holder.INSTANCE;
                        }
                    
                        public void connect() {
                            System.out.println("Connection established successfully.");
                        }
                    }
                    ```
                    """;
            }
            return """
                ### SpringMentor AI Code Generator (Mock Fallback Mode)
                
                Here is a starter code snippet demonstrating Java OOP principles:
                
                ```java
                public class Student {
                    private String name;
                    private int score;
                
                    public Student(String name, int score) {
                        this.name = name;
                        this.score = score;
                    }
                
                    public void displayDetails() {
                        System.out.println("Student: " + name + " | Score: " + score);
                    }
                }
                ```
                """;
        }
 
        if ("PROJECT".equalsIgnoreCase(contextType)) {
            if (cleaned.contains("employee")) {
                return getEmployeeProjectTemplate();
            } else if (cleaned.contains("library") || cleaned.contains("book")) {
                return getLibraryProjectTemplate();
            } else if (cleaned.contains("hospital") || cleaned.contains("patient") || cleaned.contains("doctor")) {
                return getHospitalProjectTemplate();
            } else if (cleaned.contains("bank") || cleaned.contains("account") || cleaned.contains("transaction")) {
                return getBankingProjectTemplate();
            } else if (cleaned.contains("ecommerce") || cleaned.contains("e-commerce") || cleaned.contains("product") || cleaned.contains("order") || cleaned.contains("store")) {
                return getEcommerceProjectTemplate();
            } else if (cleaned.contains("learning") || cleaned.contains("course") || cleaned.contains("student") || cleaned.contains("lms")) {
                return getLearningProjectTemplate();
            } else if (cleaned.contains("inventory") || cleaned.contains("stock") || cleaned.contains("warehouse")) {
                return getInventoryProjectTemplate();
            }
            return getGenericProjectTemplate();
        }
        if ("INTERVIEW".equalsIgnoreCase(contextType)) {
            return getFallbackInterviewResponse(prompt);
        }

        // Default Tutor fallback with dynamic topics based on keywords
        if (cleaned.contains("interface") || cleaned.contains("abstract class")) {
            return """
                ### Java Interfaces vs Abstract Classes
                
                1. Beginner Explanation: An Interface is like a contract or a list of rules that says *what* a class should do, but not *how* to do it. An Abstract Class is like a half-built house; it can lay down some concrete logic (default foundations) but still leaves some parts for the builder to construct.
                
                2. Intermediate Explanation: In Java, a class can implement multiple interfaces, allowing a form of multiple inheritance of behavior. However, it can only extend one abstract class. Abstract classes are suitable when closely related classes share common instance variables and concrete methods. Interfaces are better for declaring common behaviors among unrelated classes.
                
                3. Advanced Explanation: From a JVM perspective, interface methods are resolved at runtime using the `invokeinterface` instruction, which requires a dynamic table lookup and is slightly slower than `invokevirtual` used for class methods. With Java 8, interfaces can define `default` and `static` methods, and Java 9 added `private` methods. Yet, interfaces cannot hold instance states (fields other than public static final variables).
                
                4. Real World Analogy: An Interface is like a driver's license (anyone can hold it, but it requires you to steer() and brake()). An Abstract Class is like a generic `Automobile` class that defines a metal chassis and steering wheel, but expects a subclass to choose the fuel type and mount the engine.
                
                5. Code Example:
                ```java
                // Interface: contract for behavior
                public interface Engine {
                    void start();
                    default void emergencyStop() {
                        System.out.println("Emergency stop triggered!");
                    }
                }
                
                // Abstract class: shares structure and logic
                public abstract class Vehicle {
                    protected String model;
                    
                    public Vehicle(String model) {
                        this.model = model;
                    }
                    
                    public abstract void drive();
                }
                ```
                
                6. Common Mistakes:
                - Mistake 1: Defining instance fields inside an abstract class that should just represent stateless behaviors.
                - Mistake 2: Making all methods in an interface `default` just to bypass abstract class limits, creating messy API structures.
                
                7. Best Practices:
                - Rule: Program to interfaces, not implementations, to enable loose coupling.
                - Rule: Keep interfaces small and focused, adhering to the Interface Segregation Principle (ISP).
                
                8. Interview Questions:
                Q: Why does Java allow multiple interfaces but only a single parent class?
                A: To avoid the "Diamond Problem" of multiple inheritance of state (where a subclass inherits conflicting instance fields from multiple parents).
                
                Q: When should you prefer an abstract class over an interface?
                A: Prefer abstract classes when you need to share state (instance variables) and default implementations across multiple tightly coupled subclasses.
                
                9. Quiz:
                Q: Which instruction is used by the JVM to invoke a method declared in an interface?
                A) invokevirtual
                B) invokestatic
                C) invokeinterface
                D) invokespecial
                Correct Option: C
                Explanation: The invokeinterface instruction handles method resolution for interface types by dynamically finding the correct implementation class method in the interface table.
                
                10. Assignment:
                Create a `PaymentGateway` interface with a `processPayment(double amount)` method. Implement `PaypalGateway` and `StripeGateway` classes, demonstrating polymorphism.
                
                11. Game for learning:
                Scenario: You are designing a physics simulation. You need to model objects that can be moved (e.g. players, blocks, clouds).
                - [Option A] Create an abstract base class `PhysicalObject` with positions `x` and `y`, forcing all movable items to inherit it.
                - [Option B] Declare a `Movable` interface with `void move(double dx, double dy)`, so any class can adopt it.
                - [Option C] Design a class that handles movements globally using a giant switch-case check-off block.
                Correct Option: B
                Explanation: Using an interface couples the behavior (`move`) without forcing a class inheritance tree. This lets diverse objects (a user player, a floating cloud, a bouncy ball) implement moving logic independently.
                """;
        }
 
        if (cleaned.contains("dependency") || cleaned.contains("di") || cleaned.contains("ioc")) {
            return """
                ### Dependency Injection (DI) & IoC Container
                
                1. Beginner Explanation: Dependency Injection means instead of creating your own tools inside your code (like typing `new Engine()` inside a `Car` constructor), someone else (the Spring IoC Container) creates the tool and hands it to you when you start up.
                
                2. Intermediate Explanation: Inversion of Control (IoC) is the principle where application control is transferred to a container. Dependency Injection is the pattern implementing IoC. Spring supports three types: Constructor injection (recommended), Setter injection, and Field injection. Eager bean creation is handled by Spring context on startup.
                
                3. Advanced Explanation: At runtime, Spring scans metadata (@Component, @Service) using package component scanners. It instantiates the beans and injects dependencies via reflection or direct constructors. Constructor injection supports final fields (immutability), ensures dependencies are never null, and makes writing unit tests easy without needing mock context runners.
                
                4. Real World Analogy: Building a class without DI is like driving to the forest, cutting down a tree, and building your own desk. DI is like hiring an interior designer (the Spring Container); you just tell them where you want the desk (using @Autowired), and it appears there fully assembled.
                
                5. Code Example:
                ```java
                @Component
                public class Engine {
                    public void start() {
                        System.out.println("Engine starts... Vroom!");
                    }
                }
                
                @Component
                public class Car {
                    private final Engine engine; // Immutable dependency
                    
                    // Constructor Injection
                    @Autowired
                    public Car(Engine engine) {
                        this.engine = engine;
                    }
                    
                    public void drive() {
                        engine.start();
                    }
                }
                ```
                
                6. Common Mistakes:
                - Mistake 1: Using field injection `@Autowired private Engine engine;`. This hides dependencies, makes unit testing difficult, and violates final immutability.
                - Mistake 2: Creating circular dependencies where ServiceA depends on ServiceB, and ServiceB depends on ServiceA, causing BeanCurrentlyInCreationException.
                
                7. Best Practices:
                - Rule: Always use constructor injection for mandatory dependencies.
                - Rule: Program to interface beans to easily swap mock implementations in test profiles.
                
                8. Interview Questions:
                Q: What is the difference between @Component, @Service, and @Repository annotations?
                A: They are functionally similar stereotype annotations, but @Service signifies business layers, @Repository adds automatic persistence exception translation, and @Component is the generic stereotype.
                
                Q: How do you resolve circular dependencies in Spring?
                A: The best fix is to decouple them using events (ApplicationEventPublisher), refactoring shared logic to a third service, or using `@Lazy` as a quick bypass.
                
                9. Quiz:
                Q: Which dependency injection strategy is officially recommended by the Spring team?
                A) Field Injection
                B) Constructor Injection
                C) Setter Injection
                D) Interface Injection
                Correct Option: B
                Explanation: Constructor injection ensures dependencies are required, immutable, and simplifies unit tests without needing reflection frameworks.
                
                10. Assignment:
                Create a `MessageService` interface (SMS/Email implementations) and inject it into a `NotificationController` using Constructor Injection.
                
                11. Game for learning:
                Scenario: You are building a secure User Management service. The `UserService` needs a `PasswordEncoder` bean to register users.
                - [Option A] Type `private PasswordEncoder encoder = new BCryptPasswordEncoder();` directly inside the class.
                - [Option B] Annotate `UserService` fields with `@Autowired private PasswordEncoder encoder;`.
                - [Option C] Declare `private final PasswordEncoder encoder` and inject it through the constructor.
                Correct Option: C
                Explanation: Constructor injection allows you to mark the field as final, ensures it cannot be null at runtime, and makes it simple to supply mock encoders in unit tests.
                """;
        }
 
        if (cleaned.contains("hibernate") || cleaned.contains("jpa") || cleaned.contains("n+1") || cleaned.contains("orm")) {
            return """
                ### Hibernate, JPA and the N+1 Query Problem
                
                1. Beginner Explanation: ORM (Object-Relational Mapping) maps database rows to Java classes automatically. The N+1 problem is like a shopping mistake: you fetch a list of 10 customers (1 query), and then, to see their profile details, you go back to the database 10 times to query each customer profile individually (N queries), totaling 11 (N+1) queries instead of doing it all in one trip.
                
                2. Intermediate Explanation: In JPA, entities can be fetched lazily (FetchType.LAZY) or eagerly (FetchType.EAGER). Lazy loading is the default for @OneToMany relationships. If you iterate over parent entities and touch their lazy child collections in a loop, Hibernate fires N additional select queries. This destroys application performance.
                
                3. Advanced Explanation: To resolve N+1, you must tell Hibernate to fetch child entities alongside parent entities using a fetch join in JPQL (e.g. `SELECT c FROM Customer c JOIN FETCH c.orders`). Alternatively, you can use `@EntityGraph` annotations or Hibernate's `@BatchSize` annotation to batch the fetching of lazy relations into a configured bulk query count.
                
                4. Real World Analogy: If you hire 10 taxi drivers (parents), Eager loading is booking 10 accompanying tour guides (children) immediately regardless of whether you need them. Lazy loading is calling them only when needed. The N+1 problem is sending a messenger back to the taxi depot 10 separate times for each guide, instead of ordering them all in one call (JOIN FETCH).
                
                5. Code Example:
                ```java
                @Entity
                public class Author {
                    @Id @GeneratedValue private Long id;
                    private String name;
                    
                    @OneToMany(mappedBy = "author", fetch = FetchType.LAZY)
                    private List<Book> books;
                }
                
                // Resolution in Repository
                @Repository
                public interface AuthorRepository extends JpaRepository<Author, Long> {
                    @Query("SELECT a FROM Author a JOIN FETCH a.books")
                    List<Author> findAllWithBooks();
                }
                ```
                
                6. Common Mistakes:
                - Mistake 1: Setting `@OneToMany(fetch = FetchType.EAGER)` globally. This loads massive tables into memory unnecessarily, causing heavy heap usage.
                - Mistake 2: Using transactional loops that call lazy attributes without session wrappers, throwing `LazyInitializationException`.
                
                7. Best Practices:
                - Rule: Keep relations LAZY by default.
                - Rule: Use custom repository fetch joins or EntityGraphs only on endpoints that require parent and children tables combined.
                
                8. Interview Questions:
                Q: What is the difference between LazyInitializationException and EntityNotFoundException?
                A: LazyInitializationException occurs when you attempt to access a lazy collection/property after the Hibernate Session has closed. EntityNotFoundException occurs when fetching a proxy object by ID that does not exist in the DB.
                
                Q: How does JOIN FETCH affect paging queries in Hibernate?
                A: When using JOIN FETCH with pagination in JPA repositories, Hibernate fetches all rows and performs pagination in memory (in memory sorting), which can cause OutOfMemoryErrors for large datasets. You should use secondary subqueries or batch fetching instead.
                
                9. Quiz:
                Q: What is the best JPQL keyword strategy to load child relationships in a single database query?
                A) INNER JOIN
                B) JOIN FETCH
                C) LEFT OUTER JOIN
                D) SELECT DISTINCT
                Correct Option: B
                Explanation: JOIN FETCH commands the ORM mapper to run a SQL join and populate both parent and child object structures in a single query transaction.
                
                10. Assignment:
                Set up a Parent (`Department`) and Child (`Employee`) relationship, write a repository query using `@EntityGraph` that fetches departments with their employees, and verify SQL logs.
                
                11. Game for learning:
                Scenario: Your application page takes 15 seconds to load a list of 100 courses and their registered students because Hibernate fires 101 SQL SELECT statements.
                - [Option A] Change Course fetch type to FetchType.EAGER.
                - [Option B] Configure a Redis cache to cache courses.
                - [Option C] Rewrite the query to use JOIN FETCH: "SELECT c FROM Course c JOIN FETCH c.students".
                Correct Option: C
                Explanation: JOIN FETCH loads courses and students in a single query join, reducing database roundtrips from 101 to 1 and speeding up the page load instantly.
                """;
        }
 
        if (cleaned.contains("security") || cleaned.contains("jwt") || cleaned.contains("auth")) {
            return """
                ### JWT Authentication & Spring Security
                
                1. Beginner Explanation: Spring Security protects your application. JWT (JSON Web Token) is like a secure digital access wristband. Once you log in (authenticate), you get this signed wristband (JWT). For other APIs, you just show this token in the header, and the server lets you in without asking for password credentials again.
                
                2. Intermediate Explanation: In Spring Boot, request filtering is managed by the `SecurityFilterChain` bean. A custom JWT Filter intercepts incoming HTTP requests, extracts the JWT token from the `Authorization: Bearer <token>` header, parses and validates the signature, loads user details into an `Authentication` object, and sets it in Spring's `SecurityContextHolder`.
                
                3. Advanced Explanation: JWT consists of three parts: Header, Payload (claims), and Signature. Signature validation is stateless: the server verifies it using a shared secret key (HMAC) or asymmetric keys (RSA/ECDSA) without calling database records. The `SecurityContextHolder` utilizes `ThreadLocal` storage. In asynchronous tasks, the context must be propagated using delegating security executors.
                
                4. Real World Analogy: Log-in is like going to a theme park ticket counter. Authentication is checking your identity. Once confirmed, they clip a secure, signed wristband (JWT) on your arm. For rides (APIs), you don't show your ID card (password); operators just check the wristband signature.
                
                5. Code Example:
                ```java
                public class JwtAuthFilter extends OncePerRequestFilter {
                    @Override
                    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
                            throws ServletException, IOException {
                        String header = request.getHeader("Authorization");
                        if (header != null && header.startsWith("Bearer ")) {
                            String token = header.substring(7);
                            if (validateToken(token)) {
                                String username = getUsername(token);
                                UsernamePasswordAuthenticationToken auth = 
                                    new UsernamePasswordAuthenticationToken(username, null, List.of(new SimpleGrantedAuthority("ROLE_USER")));
                                SecurityContextHolder.getContext().setAuthentication(auth);
                            }
                        }
                        filterChain.doFilter(request, response);
                    }
                }
                ```
                
                6. Common Mistakes:
                - Mistake 1: Storing sensitive data (like passwords) inside the JWT payload. The payload is only base64 encoded, not encrypted, meaning anyone can read it.
                - Mistake 2: Hardcoding the JWT signing secret in source code, exposing it to repo viewers.
                
                7. Best Practices:
                - Rule: Keep access tokens short-lived (e.g. 15 minutes) and implement sliding session logic using secure HttpOnly cookies for refresh tokens.
                - Rule: Always store JWT secret keys in environmental vault managers.
                
                8. Interview Questions:
                Q: What is the difference between Authentication and Authorization in Spring Security?
                A: Authentication verifies *who* the user is (e.g. username/password, JWT). Authorization checks *what* resources or permissions they have (roles like ROLE_ADMIN, authorities).
                
                Q: Why should JWT secret keys be at least 256 bits (32 bytes)?
                A: Short keys are vulnerable to brute-force offline guessing attacks. Standard algorithms like HS256 enforce a minimum key size for cryptographic strength.
                
                9. Quiz:
                Q: Which security component holds details about the currently authenticated user session in Spring?
                A) SecurityFilterChain
                B) SecurityContextHolder
                C) UserDetailsManager
                D) AuthenticationProvider
                Correct Option: B
                Explanation: SecurityContextHolder stores the SecurityContext, which contains the Authentication details of the currently executing thread.
                
                10. Assignment:
                Configure a custom `SecurityFilterChain` bean that permits public access to `/api/v1/auth/**` and requires JWT validation for `/api/v1/admin/**`.
                
                11. Game for learning:
                Scenario: An attacker attempts to steal user credentials by intercepting the database. You want to secure your system.
                - [Option A] Encrypt all communication lines using local key arrays.
                - [Option B] Implement JWT tokens with base64 encoded user details without signing.
                - [Option C] Implement signed JWT tokens with short lifespans, stored in HttpOnly cookies, and password hashing using BCrypt.
                Correct Option: C
                Explanation: BCrypt prevents credential discovery if the database leaks, while signed JWTs in HttpOnly cookies protect user sessions from XSS scripting access.
                """;
        }
 
        if (cleaned.contains("microservices") || cleaned.contains("feign") || cleaned.contains("communication") || cleaned.contains("webclient")) {
            return """
                ### Microservices Architecture & Communication
                
                1. Beginner Explanation: Microservices is an architecture where you break down a massive software application into small, independent sub-programs that run on different computers and communicate over the network. It's like replacing a giant kitchen cooker with a team of chefs who pass ingredients back and forth.
                
                2. Intermediate Explanation: Services communicate using synchronous protocols (REST APIs via `OpenFeign` or `WebClient`) or asynchronous message brokers (Kafka, RabbitMQ). Service Discovery (Eureka Server) coordinates network mappings dynamically, and API Gateways handle routing and authorization checks.
                
                3. Advanced Explanation: In synchronous architectures, network timeouts and cascading failures must be managed. Circuit Breakers (Resilience4j) monitor response rates. If errors cross a threshold, the circuit opens, redirecting requests to fallbacks immediately to save thread pools. Saga patterns handle distributed transactions using local transactions and compensating actions.
                
                4. Real World Analogy: A monolith is like a Swiss Army knife. If one tool breaks, you throw the whole knife away. Microservices is a toolbox of separate tools. If the drill breaks, you repair or scale up the drill, and the hammer and screwdriver keep working fine.
                
                5. Code Example:
                ```java
                // Declarative REST client using OpenFeign
                @FeignClient(name = "inventory-service", fallback = InventoryFallback.class)
                public interface InventoryClient {
                    @GetMapping("/api/items/{id}/check")
                    boolean checkStock(@PathVariable("id") Long itemId);
                }
                
                @Component
                public class InventoryFallback implements InventoryClient {
                    @Override
                    public boolean checkStock(Long itemId) {
                        return false; // Fallback response if service is down
                    }
                }
                ```
                
                6. Common Mistakes:
                - Mistake 1: Hardcoding microservice URLs (localhost:8081) in source configurations, making scaling or cloud deployments impossible.
                - Mistake 2: Creating a distributed monolith by coupling databases (e.g. sharing a single MySQL schema between separate microservices).
                
                7. Best Practices:
                - Rule: Always design a Database-per-Service architecture to ensure absolute decoupling.
                - Rule: Secure service communications using TLS and internal signed API tokens.
                
                8. Interview Questions:
                Q: What is a Circuit Breaker and when does it transition to the 'Half-Open' state?
                A: A Circuit Breaker blocks downstream calls if error rates are too high. It transitions to 'Half-Open' after a cooldown period, allowing a limited number of test requests to verify if the downstream service has recovered.
                
                Q: How do you maintain data consistency across microservices database bounds?
                A: By avoiding two-phase commits (2PC) and implementing asynchronous, event-driven architecture using the Saga Pattern (orchestrated or choreographed) or transactional outbox patterns.
                
                9. Quiz:
                Q: Which distributed architecture pattern coordinates rollback tasks when a transaction fails in microservices?
                A) Singleton
                B) Adapter
                C) Saga Pattern
                D) MVC
                Correct Option: C
                Explanation: The Saga Pattern executes a sequence of local transactions, using compensating transactions to rollback updates if a step fails.
                
                10. Assignment:
                Configure a Eureka Server and a Eureka Client application, verifying that the client registers successfully and is visible in the Eureka dashboard.
                
                11. Game for learning:
                Scenario: Your payment service goes offline during peak sale hours. The checkout service starts piling up failing threads waiting for connection timeouts.
                - [Option A] Deploy 5 more instances of the payment service.
                - [Option B] Configure a Circuit Breaker on the checkout service that returns a generic "Payment temporary offline" fallback response.
                - [Option C] Loop request attempts until the payment service responds.
                Correct Option: B
                Explanation: A circuit breaker trips immediately when payment service goes down, preventing the checkout service from locking up all its threads and crashing.
                """;
        }
 
        if (cleaned.contains("system design") || cleaned.contains("monolith") || cleaned.contains("microservice") || cleaned.contains("architecture")) {
            return """
                ### System Design: Monolith vs Microservices
                
                1. Beginner Explanation: System Design is like planning a city. A monolithic application is like putting the city hall, school, hospital, and fire station all inside one giant building. A microservice architecture is putting them in separate buildings connected by streets (networks).
                
                2. Intermediate Explanation: Monoliths share memory, have single code repositories, and are simple to deploy. However, scaling requires scaling the entire application. Microservices split business subdomains (Bounded Contexts) into standalone deployment units. While they support independent scaling and technology diversity, they introduce distributed debugging, deployment, and data consistency complexities.
                
                3. Advanced Explanation: In system design, scalability is achieved through horizontal replication (adding more nodes) behind load balancers. Communication patterns must be resilient (retry configurations, circuit breakers). Eventual Consistency is managed using Event Sourcing or Saga patterns. Distributed tracing (OpenTelemetry) is required to trace requests across microservices networks.
                
                4. Real World Analogy: A monolith is like a cruise ship: one big machine, easy to coordinate, but if the engine room floods, the whole ship stops. Microservices are a fleet of small speedboats: more complex to navigate, but if one engine fails, the others keep moving forward.
                
                5. Code Example:
                ```java
                // Conceptual architecture entry point: API Gateway Routing Configuration
                @Configuration
                public class GatewayConfig {
                    @Bean
                    public RouteLocator customRouteLocator(RouteLocatorBuilder builder) {
                        return builder.routes()
                            .route("user-route", r -> r.path("/api/users/**").uri("lb://user-service"))
                            .route("order-route", r -> r.path("/api/orders/**").uri("lb://order-service"))
                            .build();
                    }
                }
                ```
                
                6. Common Mistakes:
                - Mistake 1: Decomposing a monolith into microservices without dividing databases, causing database lock bottlenecks.
                - Mistake 2: Building microservices for a small team, adding network and deployment overhead without any scaling benefits.
                
                7. Best Practices:
                - Rule: Start with a well-structured monolith and split it into microservices only when domain scaling boundaries demand it.
                - Rule: Design microservices boundaries around Domain-Driven Design (DDD) subdomains.
                
                8. Interview Questions:
                Q: What is the CAP Theorem and how does it apply to distributed databases?
                A: CAP theorem states that a distributed system can guarantee only two out of three attributes: Consistency, Availability, and Partition Tolerance. In network partitions, database designers must choose between absolute consistency (blocking updates) or high availability (eventual consistency).
                
                Q: What is horizontal scaling vs vertical scaling?
                A: Vertical scaling means upgrading the resources (CPU, RAM) of a single server. Horizontal scaling means adding more servers to the network cluster, dividing incoming traffic using load balancers.
                
                9. Quiz:
                Q: Which principle of Domain-Driven Design helps define boundary limits for separate microservices?
                A) Entity
                B) Value Object
                C) Bounded Context
                D) Aggregate Root
                Correct Option: C
                Explanation: Bounded Context defines a explicit boundary within which a domain model applies, matching the ideal scoping boundary for a microservice.
                
                10. Assignment:
                Draw a system architecture layout showing a client request path passing through an API Gateway, Load Balancer, Authing service, and Core services.
                
                11. Game for learning:
                Scenario: Your application has a sudden traffic spike. Your single database instance hits 100% CPU usage, making all queries timeout.
                - [Option A] Add more application servers.
                - [Option B] Split the database into read-replicas (horizontal write-read split) and add cache layers.
                - [Option C] Rewrite the application code in a faster programming language.
                Correct Option: B
                Explanation: Adding read-replicas offloads read queries from the primary database, resolving CPU load bottlenecks directly without changing core business logic.
                """;
        }
 
        // Default Tutor fallback template showing layout and instructions
        return """
            ### SpringMentor AI Tutor (Mock Fallback Mode)
            
            Welcome! I am currently running in fallback mode because no live `GEMINI_API_KEY` was found in the application configurations.
            
            However, I can still tutor you! Here are some common topics you can ask me:
            - **Dependency Injection (DI)**
            - **Interfaces vs Abstract Classes**
            - **JPA & Hibernate N+1 Problem**
            - **JWT Authentication & Security**
            - **Microservices Communication (Feign)**
            - **System Design (Monolith vs Microservices)**
            
            Try asking one of the questions above (e.g., "Explain Dependency Injection") to see a fully structured 11-section response!
            
            ---
            
            Below is a sample of how I structure every architecture topic:
            
            ### 1. Beginner Explanation
            A simple analogy-based explanation for absolute beginners.
            
            ### 2. Intermediate Explanation
            Structural choices, interfaces, and framework configurations.
            
            ### 3. Advanced Explanation
            Low-level JVM heap, bytecode, performance optimization, and thread-safety details.
            
            ### 4. Real World Analogy
            A visual, real-world comparison.
            
            ### 5. Code Example
            ```java
            public class JavaArchitect {
                public void guide() {
                    System.out.println("Follow SOLID principles!");
                }
            }
            ```
            
            ### 6. Common Mistakes
            1. Hardcoding configurations instead of externalizing properties.
            2. Masking exceptions.
            
            ### 7. Best Practices
            1. Write testable code using Dependency Injection.
            2. Program to interfaces, not implementations.
            
            ### 8. Interview Questions
            Q: What are the SOLID principles?
            A: Single Responsibility, Open-Closed, Liskov Substitution, Interface Segregation, and Dependency Inversion.
            
            ### 9. Quiz
            Q: Which SOLID principle suggests classes should be open for extension but closed for modification?
            A) SRP
            B) OCP
            C) LSP
            D) ISP
            Correct Option: B
            Explanation: Open-Closed Principle (OCP) states that software entities should be open for extension, but closed for modification.
            
            ### 10. Assignment
            Refactor a coupled Java program to use interfaces and constructor injection.
            
            ### 11. Game for learning
            Scenario: You need to design a system that formats reports in CSV, PDF, and HTML formats.
            - [Option A] Create a single `ReportFormatter` class with big if-else blocks checking format type.
            - [Option B] Declare a `Formatter` interface and implement `CsvFormatter`, `PdfFormatter`, and `HtmlFormatter`.
            - [Option C] Use subclasses of `Report` to override format rendering code inside reports.
            Correct Option: B
            Explanation: This adheres to the Open-Closed Principle. To add a new format, you simply implement a new interface class without modifying existing code.
            """;
    }

    // JSON DTO wrappers matching Gemini REST payload specs
    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    public static class GeminiRequest {
        private List<Content> contents;

        @Getter @Setter @NoArgsConstructor @AllArgsConstructor
        public static class Content {
            private String role;
            private List<Part> parts;
        }

        @Getter @Setter @NoArgsConstructor @AllArgsConstructor
        public static class Part {
            private String text;
        }

        @Getter @Setter @NoArgsConstructor @AllArgsConstructor
        public static class SystemInstruction {
            private List<Part> parts;
        }

        // Subclass to construct body with both contents and system instruction
        @Getter @Setter @NoArgsConstructor @AllArgsConstructor
        public static class SystemInstructionWrapper extends GeminiRequest {
            private SystemInstruction systemInstruction;

            public SystemInstructionWrapper(List<Content> contents, SystemInstruction systemInstruction) {
                super(contents);
                this.systemInstruction = systemInstruction;
            }
        }
    }

    private String getEmployeeProjectTemplate() {
        return """
            1. Architecture:
            A standard 3-Tier Layered Monolithic Architecture:
            - Presentation Layer: React Frontend SPA communicating over REST.
            - Business Logic Layer: Spring Boot Services with Transaction boundaries.
            - Persistence Layer: Spring Data JPA mapping to H2/MySQL database.
            
            2. Database Schema:
            ```sql
            CREATE TABLE departments (
                id BIGINT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(100) NOT NULL UNIQUE
            );
            CREATE TABLE employees (
                id BIGINT AUTO_INCREMENT PRIMARY KEY,
                first_name VARCHAR(50) NOT NULL,
                last_name VARCHAR(50) NOT NULL,
                email VARCHAR(100) NOT NULL UNIQUE,
                salary DECIMAL(10,2) NOT NULL,
                department_id BIGINT,
                FOREIGN KEY (department_id) REFERENCES departments(id)
            );
            CREATE INDEX idx_employee_email ON employees(email);
            ```
            
            3. Entity:
            ```java
            package com.springmentor.entity;
            
            import jakarta.persistence.*;
            import java.math.BigDecimal;
            
            @Entity
            @Table(name = "employees")
            public class Employee {
                @Id
                @GeneratedValue(strategy = GenerationType.IDENTITY)
                private Long id;
                private String firstName;
                private String lastName;
                private String email;
                private BigDecimal salary;
                
                @ManyToOne(fetch = FetchType.LAZY)
                @JoinColumn(name = "department_id")
                private Department department;
                
                // Getters and Setters
            }
            ```
            
            4. DTO:
            ```java
            package com.springmentor.dto;
            
            import java.math.BigDecimal;
            
            public record EmployeeRequest(
                String firstName,
                String lastName,
                String email,
                BigDecimal salary,
                Long departmentId
            ) {}
            
            public record EmployeeResponse(
                Long id,
                String firstName,
                String lastName,
                String email,
                BigDecimal salary,
                String departmentName
            ) {}
            ```
            
            5. Repository:
            ```java
            package com.springmentor.repository;
            
            import com.springmentor.entity.Employee;
            import org.springframework.data.jpa.repository.JpaRepository;
            import org.springframework.stereotype.Repository;
            import java.util.Optional;
            
            @Repository
            public interface EmployeeRepository extends JpaRepository<Employee, Long> {
                Optional<Employee> findByEmail(String email);
            }
            ```
            
            6. Service:
            ```java
            package com.springmentor.service;
            
            import com.springmentor.dto.*;
            import com.springmentor.entity.*;
            import com.springmentor.repository.*;
            import org.springframework.stereotype.Service;
            import org.springframework.transaction.annotation.Transactional;
            
            @Service
            @Transactional
            public class EmployeeService {
                private final EmployeeRepository employeeRepository;
                private final DepartmentRepository departmentRepository;
                
                public EmployeeService(EmployeeRepository er, DepartmentRepository dr) {
                    this.employeeRepository = er;
                    this.departmentRepository = dr;
                }
                
                public EmployeeResponse create(EmployeeRequest request) {
                    Department dep = departmentRepository.findById(request.departmentId())
                        .orElseThrow(() -> new RuntimeException("Department not found"));
                    Employee emp = new Employee();
                    emp.setFirstName(request.firstName());
                    emp.setLastName(request.lastName());
                    emp.setEmail(request.email());
                    emp.setSalary(request.salary());
                    emp.setDepartment(dep);
                    Employee saved = employeeRepository.save(emp);
                    return new EmployeeResponse(saved.getId(), saved.getFirstName(), saved.getLastName(), saved.getEmail(), saved.getSalary(), dep.getName());
                }
            }
            ```
            
            7. Controller:
            ```java
            package com.springmentor.controller;
            
            import com.springmentor.dto.*;
            import com.springmentor.service.EmployeeService;
            import jakarta.validation.Valid;
            import org.springframework.http.HttpStatus;
            import org.springframework.http.ResponseEntity;
            import org.springframework.web.bind.annotation.*;
            
            @RestController
            @RequestMapping("/api/employees")
            public class EmployeeController {
                private final EmployeeService employeeService;
                
                public EmployeeController(EmployeeService s) {
                    this.employeeService = s;
                }
                
                @PostMapping
                public ResponseEntity<EmployeeResponse> createEmployee(@Valid @RequestBody EmployeeRequest request) {
                    return ResponseEntity.status(HttpStatus.CREATED).body(employeeService.create(request));
                }
            }
            ```
            
            8. Security:
            ```java
            @Configuration
            public class SecurityConfig {
                @Bean
                public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
                    http.csrf(csrf -> csrf.disable())
                        .authorizeHttpRequests(auth -> auth
                            .requestMatchers("/api/employees/**").hasRole("HR")
                            .anyRequest().authenticated()
                        )
                        .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS));
                    return http.build();
                }
            }
            ```
            
            9. Validation:
            Inputs are validated at the Controller boundaries using standard constraints:
            - `@NotBlank(message = "First name is required")`
            - `@Email(message = "Valid email address is required")`
            - `@NotNull` and `@Positive` for salary bounds.
            
            10. Exception Handling:
            ```java
            @RestControllerAdvice
            public class GlobalExceptionHandler {
                @ExceptionHandler(RuntimeException.class)
                public ResponseEntity<String> handleRuntime(RuntimeException ex) {
                    return ResponseEntity.status(HttpStatus.NOT_FOUND).body(ex.getMessage());
                }
            }
            ```
            
            11. Swagger:
            ```java
            @Configuration
            public class OpenApiConfig {
                @Bean
                public OpenAPI customOpenAPI() {
                    return new OpenAPI()
                        .info(new Info().title("Employee Management API").version("1.0.0").description("HR Employee Database Administration"));
                }
            }
            ```
            
            12. React Frontend:
            ```jsx
            import React, { useState, useEffect } from 'react';
            
            export default function EmployeeList() {
              const [employees, setEmployees] = useState([]);
              
              useEffect(() => {
                fetch('/api/employees')
                  .then(res => res.json())
                  .then(data => setEmployees(data));
              }, []);
              
              return (
                <div className="p-6 bg-slate-900 min-h-screen text-white">
                  <h1 className="text-2xl font-bold mb-4">Employee Roster</h1>
                  <div className="grid gap-4">
                    {employees.map(emp => (
                      <div key={emp.id} className="p-4 bg-slate-800 rounded-xl border border-slate-700">
                        <p className="font-semibold">{emp.firstName} {emp.lastName}</p>
                        <p className="text-xs text-slate-400">{emp.email} | {emp.departmentName}</p>
                      </div>
                    ))}
                  </div>
                </div>
              );
            }
            ```
            
            13. Deployment Guide:
            ```dockerfile
            # Dockerfile
            FROM openjdk:21-jdk-slim
            ARG JAR_FILE=target/*.jar
            COPY ${JAR_FILE} app.jar
            ENTRYPOINT ["java", "-jar", "/app.jar"]
            ```
            
            Deploy database and app with:
            ```yaml
            # docker-compose.yml
            version: '3.8'
            services:
              mysql:
                image: mysql:8.0
                environment:
                  MYSQL_DATABASE: hr_db
                  MYSQL_ROOT_PASSWORD: password
                ports:
                  - "3306:3306"
              app:
                image: employee-service:latest
                ports:
                  - "8080:8080"
                depends_on:
                  - mysql
            ```
            """;
    }

    private String getLibraryProjectTemplate() {
        return """
            1. Architecture:
            A clean 3-tier Layered Architecture for Library Administration:
            - Client Layer: React SPA managing catalog searches and borrowing transactions.
            - Controller Layer: Spring Boot endpoint mapping book APIs.
            - Database: Embedded database mapping catalog indices.
            
            2. Database Schema:
            ```sql
            CREATE TABLE books (
                id BIGINT AUTO_INCREMENT PRIMARY KEY,
                title VARCHAR(150) NOT NULL,
                author VARCHAR(100) NOT NULL,
                isbn VARCHAR(20) NOT NULL UNIQUE,
                available BOOLEAN DEFAULT TRUE
            );
            CREATE TABLE borrow_records (
                id BIGINT AUTO_INCREMENT PRIMARY KEY,
                book_id BIGINT,
                user_id BIGINT,
                borrowed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                returned_at TIMESTAMP NULL,
                FOREIGN KEY (book_id) REFERENCES books(id)
            );
            ```
            
            3. Entity:
            ```java
            package com.springmentor.entity;
            
            import jakarta.persistence.*;
            
            @Entity
            @Table(name = "books")
            public class Book {
                @Id
                @GeneratedValue(strategy = GenerationType.IDENTITY)
                private Long id;
                private String title;
                private String author;
                private String isbn;
                private boolean available = true;
                
                // Getters and Setters
            }
            ```
            
            4. DTO:
            ```java
            package com.springmentor.dto;
            
            public record BookRequest(
                String title,
                String author,
                String isbn
            ) {}
            
            public record BookResponse(
                Long id,
                String title,
                String author,
                String isbn,
                boolean available
            ) {}
            ```
            
            5. Repository:
            ```java
            package com.springmentor.repository;
            
            import com.springmentor.entity.Book;
            import org.springframework.data.jpa.repository.JpaRepository;
            import org.springframework.stereotype.Repository;
            import java.util.Optional;
            
            @Repository
            public interface BookRepository extends JpaRepository<Book, Long> {
                Optional<Book> findByIsbn(String isbn);
            }
            ```
            
            6. Service:
            ```java
            package com.springmentor.service;
            
            import com.springmentor.dto.*;
            import com.springmentor.entity.Book;
            import com.springmentor.repository.BookRepository;
            import org.springframework.stereotype.Service;
            import org.springframework.transaction.annotation.Transactional;
            
            @Service
            @Transactional
            public class BookService {
                private final BookRepository bookRepository;
                
                public BookService(BookRepository br) {
                    this.bookRepository = br;
                }
                
                public BookResponse add(BookRequest request) {
                    Book book = new Book();
                    book.setTitle(request.title());
                    book.setAuthor(request.author());
                    book.setIsbn(request.isbn());
                    book.setAvailable(true);
                    Book saved = bookRepository.save(book);
                    return new BookResponse(saved.getId(), saved.getTitle(), saved.getAuthor(), saved.getIsbn(), saved.isAvailable());
                }
            }
            ```
            
            7. Controller:
            ```java
            package com.springmentor.controller;
            
            import com.springmentor.dto.*;
            import com.springmentor.service.BookService;
            import jakarta.validation.Valid;
            import org.springframework.http.HttpStatus;
            import org.springframework.http.ResponseEntity;
            import org.springframework.web.bind.annotation.*;
            
            @RestController
            @RequestMapping("/api/books")
            public class BookController {
                private final BookService bookService;
                
                public BookController(BookService s) {
                    this.bookService = s;
                }
                
                @PostMapping
                public ResponseEntity<BookResponse> addBook(@Valid @RequestBody BookRequest request) {
                    return ResponseEntity.status(HttpStatus.CREATED).body(bookService.add(request));
                }
            }
            ```
            
            8. Security:
            ```java
            @Configuration
            public class SecurityConfig {
                @Bean
                public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
                    http.csrf(csrf -> csrf.disable())
                        .authorizeHttpRequests(auth -> auth
                            .requestMatchers(HttpMethod.GET, "/api/books/**").permitAll()
                            .requestMatchers(HttpMethod.POST, "/api/books/**").hasRole("LIBRARIAN")
                            .anyRequest().authenticated()
                        );
                    return http.build();
                }
            }
            ```
            
            9. Validation:
            DTOLayer constraints:
            - `@NotBlank(message = "Title is required")`
            - `@NotBlank(message = "ISBN code is required")`
            - `@Size(min = 10, max = 13, message = "ISBN should be between 10 and 13 characters")`
            
            10. Exception Handling:
            ```java
            @RestControllerAdvice
            public class GlobalExceptionHandler {
                @ExceptionHandler(BookNotFoundException.class)
                public ResponseEntity<String> handleBookNotFound(BookNotFoundException ex) {
                    return ResponseEntity.status(HttpStatus.NOT_FOUND).body(ex.getMessage());
                }
            }
            ```
            
            11. Swagger:
            ```java
            @Configuration
            public class OpenApiConfig {
                @Bean
                public OpenAPI customOpenAPI() {
                    return new OpenAPI()
                        .info(new Info().title("Library Catalog System").version("1.0.0").description("APIs to search and catalog books"));
                }
            }
            ```
            
            12. React Frontend:
            ```jsx
            import React, { useState, useEffect } from 'react';
            
            export default function Catalog() {
              const [books, setBooks] = useState([]);
              
              useEffect(() => {
                fetch('/api/books')
                  .then(res => res.json())
                  .then(data => setBooks(data));
              }, []);
              
              return (
                <div className="p-6 bg-slate-900 min-h-screen text-white">
                  <h1 className="text-2xl font-bold mb-4">Library Catalog</h1>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {books.map(book => (
                      <div key={book.id} className="p-4 bg-slate-800 rounded-xl border border-slate-700">
                        <h2 className="font-bold text-lg">{book.title}</h2>
                        <p className="text-slate-400 font-medium text-sm">Author: {book.author}</p>
                        <span className={`inline-block mt-3 text-xs px-2 py-0.5 rounded ${book.available ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
                          {book.available ? 'In Stock' : 'Checked Out'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            }
            ```
            
            13. Deployment Guide:
            ```dockerfile
            # Dockerfile
            FROM openjdk:21-jdk-slim
            COPY target/*.jar app.jar
            ENTRYPOINT ["java", "-jar", "/app.jar"]
            ```
            
            Deploy database and app with:
            ```yaml
            # docker-compose.yml
            version: '3.8'
            services:
              app:
                image: library-service:latest
                ports:
                  - "8080:8080"
                environment:
                  - SPRING_DATASOURCE_URL=jdbc:h2:mem:libdb
            ```
            """;
    }

    private String getHospitalProjectTemplate() {
        return """
            1. Architecture:
            A clean layered Hospital Information architecture:
            - Client: React UI capturing registrations and slot bookings.
            - Backend Core: Spring Boot REST controllers checking slot locks.
            - Storage: Relational DB ensuring data consistency.
            
            2. Database Schema:
            ```sql
            CREATE TABLE patients (
                id BIGINT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(100) NOT NULL,
                phone VARCHAR(20) NOT NULL,
                medical_history TEXT NULL
            );
            CREATE TABLE appointments (
                id BIGINT AUTO_INCREMENT PRIMARY KEY,
                patient_id BIGINT,
                doctor_name VARCHAR(100) NOT NULL,
                appointment_date TIMESTAMP NOT NULL,
                status VARCHAR(20) NOT NULL,
                FOREIGN KEY (patient_id) REFERENCES patients(id)
            );
            ```
            
            3. Entity:
            ```java
            package com.springmentor.entity;
            
            import jakarta.persistence.*;
            import java.time.LocalDateTime;
            
            @Entity
            @Table(name = "appointments")
            public class Appointment {
                @Id
                @GeneratedValue(strategy = GenerationType.IDENTITY)
                private Long id;
                private String doctorName;
                private LocalDateTime appointmentDate;
                private String status = "SCHEDULED";
                
                @ManyToOne(fetch = FetchType.LAZY)
                @JoinColumn(name = "patient_id")
                private Patient patient;
                
                // Getters and Setters
            }
            ```
            
            4. DTO:
            ```java
            package com.springmentor.dto;
            
            import java.time.LocalDateTime;
            
            public record AppointmentRequest(
                Long patientId,
                String doctorName,
                LocalDateTime appointmentDate
            ) {}
            
            public record AppointmentResponse(
                Long id,
                String patientName,
                String doctorName,
                LocalDateTime appointmentDate,
                String status
            ) {}
            ```
            
            5. Repository:
            ```java
            package com.springmentor.repository;
            
            import com.springmentor.entity.Appointment;
            import org.springframework.data.jpa.repository.JpaRepository;
            import org.springframework.stereotype.Repository;
            import java.util.List;
            
            @Repository
            public interface AppointmentRepository extends JpaRepository<Appointment, Long> {
                List<Appointment> findByPatientId(Long patientId);
            }
            ```
            
            6. Service:
            ```java
            package com.springmentor.service;
            
            import com.springmentor.dto.*;
            import com.springmentor.entity.*;
            import com.springmentor.repository.*;
            import org.springframework.stereotype.Service;
            import org.springframework.transaction.annotation.Transactional;
            
            @Service
            @Transactional
            public class AppointmentService {
                private final AppointmentRepository appointmentRepository;
                private final PatientRepository patientRepository;
                
                public AppointmentService(AppointmentRepository ar, PatientRepository pr) {
                    this.appointmentRepository = ar;
                    this.patientRepository = pr;
                }
                
                public AppointmentResponse book(AppointmentRequest request) {
                    Patient pat = patientRepository.findById(request.patientId())
                        .orElseThrow(() -> new RuntimeException("Patient not found"));
                    Appointment app = new Appointment();
                    app.setDoctorName(request.doctorName());
                    app.setAppointmentDate(request.appointmentDate());
                    app.setPatient(pat);
                    Appointment saved = appointmentRepository.save(app);
                    return new AppointmentResponse(saved.getId(), pat.getName(), saved.getDoctorName(), saved.getAppointmentDate(), saved.getStatus());
                }
            }
            ```
            
            7. Controller:
            ```java
            package com.springmentor.controller;
            
            import com.springmentor.dto.*;
            import com.springmentor.service.AppointmentService;
            import jakarta.validation.Valid;
            import org.springframework.http.HttpStatus;
            import org.springframework.http.ResponseEntity;
            import org.springframework.web.bind.annotation.*;
            
            @RestController
            @RequestMapping("/api/appointments")
            public class AppointmentController {
                private final AppointmentService appointmentService;
                
                public AppointmentController(AppointmentService s) {
                    this.appointmentService = s;
                }
                
                @PostMapping
                public ResponseEntity<AppointmentResponse> bookAppointment(@Valid @RequestBody AppointmentRequest request) {
                    return ResponseEntity.status(HttpStatus.CREATED).body(appointmentService.book(request));
                }
            }
            ```
            
            8. Security:
            ```java
            @Configuration
            public class SecurityConfig {
                @Bean
                public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
                    http.csrf(csrf -> csrf.disable())
                        .authorizeHttpRequests(auth -> auth
                            .requestMatchers("/api/appointments/**").hasAnyRole("DOCTOR", "RECEPTIONIST")
                            .anyRequest().authenticated()
                        );
                    return http.build();
                }
            }
            ```
            
            9. Validation:
            DTO parameters:
            - `@NotNull(message = "Patient ID is required")`
            - `@NotBlank(message = "Doctor name is required")`
            - `@Future(message = "Appointment date must be in the future")`
            
            10. Exception Handling:
            ```java
            @RestControllerAdvice
            public class GlobalExceptionHandler {
                @ExceptionHandler(RuntimeException.class)
                public ResponseEntity<String> handleHospitalErrors(RuntimeException ex) {
                    return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ex.getMessage());
                }
            }
            ```
            
            11. Swagger:
            ```java
            @Configuration
            public class OpenApiConfig {
                @Bean
                public OpenAPI customOpenAPI() {
                    return new OpenAPI()
                        .info(new Info().title("Hospital Appointment API").version("1.0.0").description("Doctor slot Booking Engine"));
                }
            }
            ```
            
            12. React Frontend:
            ```jsx
            import React, { useState } from 'react';
            
            export default function AppointmentForm() {
              const [patientId, setPatientId] = useState('');
              const [doctorName, setDoctorName] = useState('');
              const [date, setDate] = useState('');
              
              const handleSubmit = (e) => {
                e.preventDefault();
                fetch('/api/appointments', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ patientId: Number(patientId), doctorName, appointmentDate: date })
                }).then(res => alert('Appointment Booked!'));
              };
              
              return (
                <form onSubmit={handleSubmit} className="p-6 max-w-md bg-slate-800 rounded-2xl text-white space-y-4">
                  <h2 className="text-xl font-bold">Schedule Appointment</h2>
                  <input type="text" placeholder="Patient ID" onChange={e => setPatientId(e.target.value)} className="w-full p-2 bg-slate-900 border border-slate-700 rounded" />
                  <input type="text" placeholder="Doctor Name" onChange={e => setDoctorName(e.target.value)} className="w-full p-2 bg-slate-900 border border-slate-700 rounded" />
                  <input type="datetime-local" onChange={e => setDate(e.target.value)} className="w-full p-2 bg-slate-900 border border-slate-700 rounded" />
                  <button className="w-full py-2 bg-indigo-600 rounded font-bold">Book Slots</button>
                </form>
              );
            }
            ```
            
            13. Deployment Guide:
            ```dockerfile
            # Dockerfile
            FROM openjdk:21-jdk-slim
            COPY target/*.jar app.jar
            ENTRYPOINT ["java", "-jar", "/app.jar"]
            ```
            
            Deploy database and app with:
            ```yaml
            # docker-compose.yml
            version: '3.8'
            services:
              app:
                image: hospital-service:latest
                ports:
                  - "8080:8080"
            ```
            """;
    }

    private String getBankingProjectTemplate() {
        return """
            1. Architecture:
            A clean Transactional Banking architecture:
            - Client: React client managing dashboard and transfer panels.
            - Service: Transaction Service with strict `@Transactional(isolation = Isolation.SERIALIZABLE)` boundaries.
            - Database: MySQL with foreign key indexations.
            
            2. Database Schema:
            ```sql
            CREATE TABLE accounts (
                id BIGINT AUTO_INCREMENT PRIMARY KEY,
                account_number VARCHAR(50) NOT NULL UNIQUE,
                balance DECIMAL(15,2) NOT NULL DEFAULT 0.00,
                owner_name VARCHAR(100) NOT NULL
            );
            CREATE TABLE transactions (
                id BIGINT AUTO_INCREMENT PRIMARY KEY,
                source_account_id BIGINT,
                target_account_id BIGINT,
                amount DECIMAL(15,2) NOT NULL,
                timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (source_account_id) REFERENCES accounts(id),
                FOREIGN KEY (target_account_id) REFERENCES accounts(id)
            );
            ```
            
            3. Entity:
            ```java
            package com.springmentor.entity;
            
            import jakarta.persistence.*;
            import java.math.BigDecimal;
            
            @Entity
            @Table(name = "accounts")
            public class Account {
                @Id
                @GeneratedValue(strategy = GenerationType.IDENTITY)
                private Long id;
                private String accountNumber;
                private BigDecimal balance;
                private String ownerName;
                
                // Getters and Setters
            }
            ```
            
            4. DTO:
            ```java
            package com.springmentor.dto;
            
            import java.math.BigDecimal;
            
            public record TransferRequest(
                String sourceAccountNumber,
                String targetAccountNumber,
                BigDecimal amount
            ) {}
            
            public record TransactionResponse(
                Long transactionId,
                String status,
                BigDecimal amount
            ) {}
            ```
            
            5. Repository:
            ```java
            package com.springmentor.repository;
            
            import com.springmentor.entity.Account;
            import org.springframework.data.jpa.repository.JpaRepository;
            import org.springframework.stereotype.Repository;
            import java.util.Optional;
            
            @Repository
            public interface AccountRepository extends JpaRepository<Account, Long> {
                Optional<Account> findByAccountNumber(String accountNumber);
            }
            ```
            
            6. Service:
            ```java
            package com.springmentor.service;
            
            import com.springmentor.dto.*;
            import com.springmentor.entity.Account;
            import com.springmentor.repository.AccountRepository;
            import org.springframework.stereotype.Service;
            import org.springframework.transaction.annotation.Transactional;
            import org.springframework.transaction.annotation.Isolation;
            import java.math.BigDecimal;
            
            @Service
            public class TransactionService {
                private final AccountRepository accountRepository;
                
                public TransactionService(AccountRepository ar) {
                    this.accountRepository = ar;
                }
                
                @Transactional(isolation = Isolation.SERIALIZABLE)
                public TransactionResponse transfer(TransferRequest request) {
                    Account source = accountRepository.findByAccountNumber(request.sourceAccountNumber())
                        .orElseThrow(() -> new RuntimeException("Source account not found"));
                    Account target = accountRepository.findByAccountNumber(request.targetAccountNumber())
                        .orElseThrow(() -> new RuntimeException("Target account not found"));
                    
                    if (source.getBalance().compareTo(request.amount()) < 0) {
                        throw new RuntimeException("Insufficient funds");
                    }
                    
                    source.setBalance(source.getBalance().subtract(request.amount()));
                    target.setBalance(target.getBalance().add(request.amount()));
                    
                    accountRepository.save(source);
                    accountRepository.save(target);
                    
                    return new TransactionResponse(1L, "SUCCESS", request.amount());
                }
            }
            ```
            
            7. Controller:
            ```java
            package com.springmentor.controller;
            
            import com.springmentor.dto.*;
            import com.springmentor.service.TransactionService;
            import jakarta.validation.Valid;
            import org.springframework.http.ResponseEntity;
            import org.springframework.web.bind.annotation.*;
            
            @RestController
            @RequestMapping("/api/transactions")
            public class TransactionController {
                private final TransactionService transactionService;
                
                public TransactionController(TransactionService s) {
                    this.transactionService = s;
                }
                
                @PostMapping("/transfer")
                public ResponseEntity<TransactionResponse> transferFunds(@Valid @RequestBody TransferRequest request) {
                    return ResponseEntity.ok(transactionService.transfer(request));
                }
            }
            ```
            
            8. Security:
            ```java
            @Configuration
            public class SecurityConfig {
                @Bean
                public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
                    http.csrf(csrf -> csrf.disable())
                        .authorizeHttpRequests(auth -> auth
                            .requestMatchers("/api/transactions/transfer").hasAuthority("ROLE_USER")
                            .anyRequest().authenticated()
                        )
                        .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS));
                    return http.build();
                }
            }
            ```
            
            9. Validation:
            Input TransferRequest parameters:
            - `@NotBlank(message = "Source account number is required")`
            - `@NotBlank(message = "Target account number is required")`
            - `@Positive(message = "Transfer amount must be positive")`
            
            10. Exception Handling:
            ```java
            @RestControllerAdvice
            public class GlobalExceptionHandler {
                @ExceptionHandler(RuntimeException.class)
                public ResponseEntity<String> handleTransferError(RuntimeException ex) {
                    return ResponseEntity.badRequest().body(ex.getMessage());
                }
            }
            ```
            
            11. Swagger:
            ```java
            @Configuration
            public class OpenApiConfig {
                @Bean
                public OpenAPI customOpenAPI() {
                    return new OpenAPI()
                        .info(new Info().title("Core Banking API").version("1.0.0").description("Safe transaction and balance transfer APIs"));
                }
            }
            ```
            
            12. React Frontend:
            ```jsx
            import React, { useState } from 'react';
            
            export default function TransferPanel() {
              const [targetAcc, setTargetAcc] = useState('');
              const [amount, setAmount] = useState('');
              
              const handleTransfer = () => {
                fetch('/api/transactions/transfer', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ sourceAccountNumber: 'ACC-1234', targetAccountNumber: targetAcc, amount: Number(amount) })
                }).then(res => res.json()).then(data => alert('Transfer result: ' + data.status));
              };
              
              return (
                <div className="p-6 max-w-sm bg-slate-800 rounded-2xl text-white space-y-4">
                  <h2 className="text-xl font-bold">Transfer Money</h2>
                  <input type="text" placeholder="Target Account" onChange={e => setTargetAcc(e.target.value)} className="w-full p-2 bg-slate-900 border border-slate-700 rounded" />
                  <input type="number" placeholder="Amount" onChange={e => setAmount(e.target.value)} className="w-full p-2 bg-slate-900 border border-slate-700 rounded" />
                  <button onClick={handleTransfer} className="w-full py-2 bg-indigo-600 rounded font-bold">Send Funds</button>
                </div>
              );
            }
            ```
            
            13. Deployment Guide:
            ```dockerfile
            # Dockerfile
            FROM openjdk:21-jdk-slim
            COPY target/*.jar app.jar
            ENTRYPOINT ["java", "-jar", "/app.jar"]
            ```
            
            Deploy database and app with:
            ```yaml
            # docker-compose.yml
            version: '3.8'
            services:
              mysql:
                image: mysql:8.0
                environment:
                  MYSQL_DATABASE: banking_db
                  MYSQL_ROOT_PASSWORD: password
                ports:
                  - "3306:3306"
              app:
                image: banking-service:latest
                ports:
                  - "8080:8080"
                depends_on:
                  - mysql
            ```
            """;
    }

    private String getEcommerceProjectTemplate() {
        return """
            1. Architecture:
            A clean layered E-commerce monolith architecture:
            - Front Layer: React Catalog dashboard with checkout Cart context hooks.
            - Controller Layer: Spring REST Controllers mapping Orders and Products.
            - DB Store: Relational schema validating foreign keys.
            
            2. Database Schema:
            ```sql
            CREATE TABLE products (
                id BIGINT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(150) NOT NULL,
                price DECIMAL(10,2) NOT NULL,
                stock INT NOT NULL DEFAULT 0
            );
            CREATE TABLE orders (
                id BIGINT AUTO_INCREMENT PRIMARY KEY,
                customer_name VARCHAR(100) NOT NULL,
                order_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                total_amount DECIMAL(10,2) NOT NULL
            );
            CREATE TABLE order_items (
                id BIGINT AUTO_INCREMENT PRIMARY KEY,
                order_id BIGINT,
                product_id BIGINT,
                quantity INT NOT NULL,
                FOREIGN KEY (order_id) REFERENCES orders(id),
                FOREIGN KEY (product_id) REFERENCES products(id)
            );
            ```
            
            3. Entity:
            ```java
            package com.springmentor.entity;
            
            import jakarta.persistence.*;
            import java.math.BigDecimal;
            
            @Entity
            @Table(name = "products")
            public class Product {
                @Id
                @GeneratedValue(strategy = GenerationType.IDENTITY)
                private Long id;
                private String name;
                private BigDecimal price;
                private int stock;
                
                // Getters and Setters
            }
            ```
            
            4. DTO:
            ```java
            package com.springmentor.dto;
            
            import java.math.BigDecimal;
            
            public record OrderRequest(
                String customerName,
                Long productId,
                int quantity
            ) {}
            
            public record OrderResponse(
                Long id,
                String customerName,
                BigDecimal totalAmount,
                String status
            ) {}
            ```
            
            5. Repository:
            ```java
            package com.springmentor.repository;
            
            import com.springmentor.entity.Product;
            import org.springframework.data.jpa.repository.JpaRepository;
            import org.springframework.stereotype.Repository;
            
            @Repository
            public interface ProductRepository extends JpaRepository<Product, Long> {}
            ```
            
            6. Service:
            ```java
            package com.springmentor.service;
            
            import com.springmentor.dto.*;
            import com.springmentor.entity.*;
            import com.springmentor.repository.*;
            import org.springframework.stereotype.Service;
            import org.springframework.transaction.annotation.Transactional;
            import java.math.BigDecimal;
            
            @Service
            @Transactional
            public class OrderService {
                private final OrderRepository orderRepository;
                private final ProductRepository productRepository;
                
                public OrderService(OrderRepository or, ProductRepository pr) {
                    this.orderRepository = or;
                    this.productRepository = pr;
                }
                
                public OrderResponse create(OrderRequest request) {
                    Product prod = productRepository.findById(request.productId())
                        .orElseThrow(() -> new RuntimeException("Product not found"));
                    if (prod.getStock() < request.quantity()) {
                        throw new RuntimeException("Product out of stock");
                    }
                    
                    prod.setStock(prod.getStock() - request.quantity());
                    productRepository.save(prod);
                    
                    Order order = new Order();
                    order.setCustomerName(request.customerName());
                    order.setTotalAmount(prod.getPrice().multiply(BigDecimal.valueOf(request.quantity())));
                    Order saved = orderRepository.save(order);
                    
                    return new OrderResponse(saved.getId(), saved.getCustomerName(), saved.getTotalAmount(), "CONFIRMED");
                }
            }
            ```
            
            7. Controller:
            ```java
            package com.springmentor.controller;
            
            import com.springmentor.dto.*;
            import com.springmentor.service.OrderService;
            import jakarta.validation.Valid;
            import org.springframework.http.HttpStatus;
            import org.springframework.http.ResponseEntity;
            import org.springframework.web.bind.annotation.*;
            
            @RestController
            @RequestMapping("/api/orders")
            public class OrderController {
                private final OrderService orderService;
                
                public OrderController(OrderService s) {
                    this.orderService = s;
                }
                
                @PostMapping
                public ResponseEntity<OrderResponse> placeOrder(@Valid @RequestBody OrderRequest request) {
                    return ResponseEntity.status(HttpStatus.CREATED).body(orderService.create(request));
                }
            }
            ```
            
            8. Security:
            ```java
            @Configuration
            public class SecurityConfig {
                @Bean
                public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
                    http.csrf(csrf -> csrf.disable())
                        .authorizeHttpRequests(auth -> auth
                            .requestMatchers(HttpMethod.POST, "/api/orders/**").authenticated()
                            .anyRequest().permitAll()
                        );
                    return http.build();
                }
            }
            ```
            
            9. Validation:
            DTO constraints:
            - `@NotBlank(message = "Customer name is required")`
            - `@NotNull(message = "Product ID is required")`
            - `@Positive(message = "Quantity must be positive")`
            
            10. Exception Handling:
            ```java
            @RestControllerAdvice
            public class GlobalExceptionHandler {
                @ExceptionHandler(RuntimeException.class)
                public ResponseEntity<String> handleException(RuntimeException ex) {
                    return ResponseEntity.badRequest().body(ex.getMessage());
                }
            }
            ```
            
            11. Swagger:
            ```java
            @Configuration
            public class OpenApiConfig {
                @Bean
                public OpenAPI customOpenAPI() {
                    return new OpenAPI()
                        .info(new Info().title("E-commerce Store API").version("1.0.0").description("Shopping and Checkout APIs"));
                }
            }
            ```
            
            12. React Frontend:
            ```jsx
            import React, { useState, useEffect } from 'react';
            
            export default function StoreCatalog() {
              const [products, setProducts] = useState([]);
              
              useEffect(() => {
                fetch('/api/products')
                  .then(res => res.json())
                  .then(data => setProducts(data));
              }, []);
              
              return (
                <div className="p-6 bg-slate-900 min-h-screen text-white">
                  <h1 className="text-2xl font-bold mb-4">Store Products</h1>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {products.map(prod => (
                      <div key={prod.id} className="p-4 bg-slate-800 rounded-xl border border-slate-700 flex flex-col justify-between">
                        <div>
                          <h2 className="font-bold text-lg">{prod.name}</h2>
                          <p className="text-emerald-400 font-bold">${prod.price}</p>
                        </div>
                        <button className="mt-4 py-2 bg-indigo-600 rounded font-semibold text-xs hover:bg-indigo-500">Add to Cart</button>
                      </div>
                    ))}
                  </div>
                </div>
              );
            }
            ```
            
            13. Deployment Guide:
            ```dockerfile
            # Dockerfile
            FROM openjdk:21-jdk-slim
            COPY target/*.jar app.jar
            ENTRYPOINT ["java", "-jar", "/app.jar"]
            ```
            
            Deploy database and app with:
            ```yaml
            # docker-compose.yml
            version: '3.8'
            services:
              app:
                image: ecommerce-service:latest
                ports:
                  - "8080:8080"
            ```
            """;
    }

    private String getLearningProjectTemplate() {
        return """
            1. Architecture:
            A clean layered LMS (Learning Management System) architecture:
            - Client: React catalog list, course enrollment cards, and modules.
            - Controller: Spring REST mappings for Courses and Registrations.
            - DB: SQL memory schema mapping courses and users.
            
            2. Database Schema:
            ```sql
            CREATE TABLE courses (
                id BIGINT AUTO_INCREMENT PRIMARY KEY,
                title VARCHAR(150) NOT NULL,
                instructor_name VARCHAR(100) NOT NULL,
                capacity INT NOT NULL DEFAULT 50
            );
            CREATE TABLE enrollments (
                id BIGINT AUTO_INCREMENT PRIMARY KEY,
                course_id BIGINT,
                student_username VARCHAR(100) NOT NULL,
                enrolled_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (course_id) REFERENCES courses(id)
            );
            ```
            
            3. Entity:
            ```java
            package com.springmentor.entity;
            
            import jakarta.persistence.*;
            
            @Entity
            @Table(name = "courses")
            public class Course {
                @Id
                @GeneratedValue(strategy = GenerationType.IDENTITY)
                private Long id;
                private String title;
                private String instructorName;
                private int capacity;
                
                // Getters and Setters
            }
            ```
            
            4. DTO:
            ```java
            package com.springmentor.dto;
            
            public record EnrollmentRequest(
                Long courseId,
                String studentUsername
            ) {}
            
            public record EnrollmentResponse(
                Long enrollmentId,
                String courseTitle,
                String studentUsername,
                String status
            ) {}
            ```
            
            5. Repository:
            ```java
            package com.springmentor.repository;
            
            import com.springmentor.entity.Course;
            import org.springframework.data.jpa.repository.JpaRepository;
            import org.springframework.stereotype.Repository;
            
            @Repository
            public interface CourseRepository extends JpaRepository<Course, Long> {}
            ```
            
            6. Service:
            ```java
            package com.springmentor.service;
            
            import com.springmentor.dto.*;
            import com.springmentor.entity.*;
            import com.springmentor.repository.*;
            import org.springframework.stereotype.Service;
            import org.springframework.transaction.annotation.Transactional;
            
            @Service
            @Transactional
            public class EnrollmentService {
                private final EnrollmentRepository enrollmentRepository;
                private final CourseRepository courseRepository;
                
                public EnrollmentService(EnrollmentRepository er, CourseRepository cr) {
                    this.enrollmentRepository = er;
                    this.courseRepository = cr;
                }
                
                public EnrollmentResponse enroll(EnrollmentRequest request) {
                    Course course = courseRepository.findById(request.courseId())
                        .orElseThrow(() -> new RuntimeException("Course not found"));
                    
                    Enrollment enroll = new Enrollment();
                    enroll.setCourse(course);
                    enroll.setStudentUsername(request.studentUsername());
                    Enrollment saved = enrollmentRepository.save(enroll);
                    
                    return new EnrollmentResponse(saved.getId(), course.getTitle(), saved.getStudentUsername(), "ENROLLED");
                }
            }
            ```
            
            7. Controller:
            ```java
            package com.springmentor.controller;
            
            import com.springmentor.dto.*;
            import com.springmentor.service.EnrollmentService;
            import jakarta.validation.Valid;
            import org.springframework.http.HttpStatus;
            import org.springframework.http.ResponseEntity;
            import org.springframework.web.bind.annotation.*;
            
            @RestController
            @RequestMapping("/api/enrollments")
            public class EnrollmentController {
                private final EnrollmentService enrollmentService;
                
                public EnrollmentController(EnrollmentService s) {
                    this.enrollmentService = s;
                }
                
                @PostMapping
                public ResponseEntity<EnrollmentResponse> enrollStudent(@Valid @RequestBody EnrollmentRequest request) {
                    return ResponseEntity.status(HttpStatus.CREATED).body(enrollmentService.enroll(request));
                }
            }
            ```
            
            8. Security:
            ```java
            @Configuration
            public class SecurityConfig {
                @Bean
                public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
                    http.csrf(csrf -> csrf.disable())
                        .authorizeHttpRequests(auth -> auth
                            .requestMatchers("/api/enrollments/**").hasRole("STUDENT")
                            .anyRequest().authenticated()
                        );
                    return http.build();
                }
            }
            ```
            
            9. Validation:
            DTO constraints:
            - `@NotNull(message = "Course ID is required")`
            - `@NotBlank(message = "Student username is required")`
            
            10. Exception Handling:
            ```java
            @RestControllerAdvice
            public class GlobalExceptionHandler {
                @ExceptionHandler(RuntimeException.class)
                public ResponseEntity<String> handleException(RuntimeException ex) {
                    return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ex.getMessage());
                }
            }
            ```
            
            11. Swagger:
            ```java
            @Configuration
            public class OpenApiConfig {
                @Bean
                public OpenAPI customOpenAPI() {
                    return new OpenAPI()
                        .info(new Info().title("Learning Management API").version("1.0.0").description("Course Syllabus & Student Enrollment APIs"));
                }
            }
            ```
            
            12. React Frontend:
            ```jsx
            import React, { useState, useEffect } from 'react';
            
            export default function Catalog() {
              const [courses, setCourses] = useState([]);
              
              useEffect(() => {
                fetch('/api/courses')
                  .then(res => res.json())
                  .then(data => setCourses(data));
              }, []);
              
              return (
                <div className="p-6 bg-slate-900 min-h-screen text-white">
                  <h1 className="text-2xl font-bold mb-4">Course Syllabus</h1>
                  <div className="grid gap-4">
                    {courses.map(course => (
                      <div key={course.id} className="p-4 bg-slate-800 rounded-xl border border-slate-700 flex justify-between items-center">
                        <div>
                          <h2 className="font-bold text-lg">{course.title}</h2>
                          <p className="text-slate-400 text-sm">Instructor: {course.instructorName}</p>
                        </div>
                        <button className="py-2 px-4 bg-indigo-600 hover:bg-indigo-500 rounded font-semibold text-xs">Enroll</button>
                      </div>
                    ))}
                  </div>
                </div>
              );
            }
            ```
            
            13. Deployment Guide:
            ```dockerfile
            # Dockerfile
            FROM openjdk:21-jdk-slim
            COPY target/*.jar app.jar
            ENTRYPOINT ["java", "-jar", "/app.jar"]
            ```
            
            Deploy database and app with:
            ```yaml
            # docker-compose.yml
            version: '3.8'
            services:
              app:
                image: lms-service:latest
                ports:
                  - "8080:8080"
            ```
            """;
    }

    private String getInventoryProjectTemplate() {
        return """
            1. Architecture:
            A standard clean layered architecture for stock control:
            - Client: React client managing products inventory lists, adjustments.
            - Backend Core: Spring Boot REST controllers mapping stock edits.
            - Storage: H2 Database mapping items count.
            
            2. Database Schema:
            ```sql
            CREATE TABLE warehouses (
                id BIGINT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(100) NOT NULL UNIQUE,
                location VARCHAR(150) NULL
            );
            CREATE TABLE inventory_items (
                id BIGINT AUTO_INCREMENT PRIMARY KEY,
                sku VARCHAR(50) NOT NULL UNIQUE,
                name VARCHAR(150) NOT NULL,
                quantity INT NOT NULL DEFAULT 0,
                warehouse_id BIGINT,
                FOREIGN KEY (warehouse_id) REFERENCES warehouses(id)
            );
            ```
            
            3. Entity:
            ```java
            package com.springmentor.entity;
            
            import jakarta.persistence.*;
            
            @Entity
            @Table(name = "inventory_items")
            public class InventoryItem {
                @Id
                @GeneratedValue(strategy = GenerationType.IDENTITY)
                private Long id;
                private String sku;
                private String name;
                private int quantity;
                
                @ManyToOne(fetch = FetchType.LAZY)
                @JoinColumn(name = "warehouse_id")
                private Warehouse warehouse;
                
                // Getters and Setters
            }
            ```
            
            4. DTO:
            ```java
            package com.springmentor.dto;
            
            public record StockUpdateRequest(
                String sku,
                int adjustmentQuantity
            ) {}
            
            public record StockUpdateResponse(
                String sku,
                String itemName,
                int updatedQuantity,
                String status
            ) {}
            ```
            
            5. Repository:
            ```java
            package com.springmentor.repository;
            
            import com.springmentor.entity.InventoryItem;
            import org.springframework.data.jpa.repository.JpaRepository;
            import org.springframework.stereotype.Repository;
            import java.util.Optional;
            
            @Repository
            public interface InventoryRepository extends JpaRepository<InventoryItem, Long> {
                Optional<InventoryItem> findBySku(String sku);
            }
            ```
            
            6. Service:
            ```java
            package com.springmentor.service;
            
            import com.springmentor.dto.*;
            import com.springmentor.entity.InventoryItem;
            import com.springmentor.repository.InventoryRepository;
            import org.springframework.stereotype.Service;
            import org.springframework.transaction.annotation.Transactional;
            
            @Service
            @Transactional
            public class InventoryService {
                private final InventoryRepository inventoryRepository;
                
                public InventoryService(InventoryRepository ir) {
                    this.inventoryRepository = ir;
                }
                
                public StockUpdateResponse adjustStock(StockUpdateRequest request) {
                    InventoryItem item = inventoryRepository.findBySku(request.sku())
                        .orElseThrow(() -> new RuntimeException("Inventory item SKU not found"));
                    
                    int newQty = item.getQuantity() + request.adjustmentQuantity();
                    if (newQty < 0) {
                        throw new RuntimeException("Negative inventory levels not allowed");
                    }
                    
                    item.setQuantity(newQty);
                    InventoryItem saved = inventoryRepository.save(item);
                    return new StockUpdateResponse(saved.getSku(), saved.getName(), saved.getQuantity(), "UPDATED");
                }
            }
            ```
            
            7. Controller:
            ```java
            package com.springmentor.controller;
            
            import com.springmentor.dto.*;
            import com.springmentor.service.InventoryService;
            import jakarta.validation.Valid;
            import org.springframework.http.ResponseEntity;
            import org.springframework.web.bind.annotation.*;
            
            @RestController
            @RequestMapping("/api/inventory")
            public class InventoryController {
                private final InventoryService inventoryService;
                
                public InventoryController(InventoryService s) {
                    this.inventoryService = s;
                }
                
                @PostMapping("/adjust")
                public ResponseEntity<StockUpdateResponse> adjustStock(@Valid @RequestBody StockUpdateRequest request) {
                    return ResponseEntity.ok(inventoryService.adjustStock(request));
                }
            }
            ```
            
            8. Security:
            ```java
            @Configuration
            public class SecurityConfig {
                @Bean
                public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
                    http.csrf(csrf -> csrf.disable())
                        .authorizeHttpRequests(auth -> auth
                            .requestMatchers("/api/inventory/adjust").hasRole("WAREHOUSE_MANAGER")
                            .anyRequest().authenticated()
                        );
                    return http.build();
                }
            }
            ```
            
            9. Validation:
            DTO constraints:
            - `@NotBlank(message = "SKU code is required")`
            - `@NotNull(message = "Adjustment quantity is required")`
            
            10. Exception Handling:
            ```java
            @RestControllerAdvice
            public class GlobalExceptionHandler {
                @ExceptionHandler(RuntimeException.class)
                public ResponseEntity<String> handleInventoryError(RuntimeException ex) {
                    return ResponseEntity.badRequest().body(ex.getMessage());
                }
            }
            ```
            
            11. Swagger:
            ```java
            @Configuration
            public class OpenApiConfig {
                @Bean
                public OpenAPI customOpenAPI() {
                    return new OpenAPI()
                        .info(new Info().title("Inventory Control API").version("1.0.0").description("APIs for Stock control and Warehouse allocation"));
                }
            }
            ```
            
            12. React Frontend:
            ```jsx
            import React, { useState, useEffect } from 'react';
            
            export default function WarehouseStock() {
              const [items, setItems] = useState([]);
              
              useEffect(() => {
                fetch('/api/inventory')
                  .then(res => res.json())
                  .then(data => setItems(data));
              }, []);
              
              return (
                <div className="p-6 bg-slate-900 min-h-screen text-white">
                  <h1 className="text-2xl font-bold mb-4">Warehouse Stock List</h1>
                  <div className="grid gap-4">
                    {items.map(item => (
                      <div key={item.id} className="p-4 bg-slate-800 rounded-xl border border-slate-700 flex justify-between items-center">
                        <div>
                          <h2 className="font-bold text-lg">{item.name}</h2>
                          <p className="text-slate-400 text-xs">SKU: {item.sku}</p>
                        </div>
                        <span className="text-indigo-400 font-extrabold text-sm">{item.quantity} In Stock</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            }
            ```
            
            13. Deployment Guide:
            ```dockerfile
            # Dockerfile
            FROM openjdk:21-jdk-slim
            COPY target/*.jar app.jar
            ENTRYPOINT ["java", "-jar", "/app.jar"]
            ```
            
            Deploy database and app with:
            ```yaml
            # docker-compose.yml
            version: '3.8'
            services:
              app:
                image: inventory-service:latest
                ports:
                  - "8080:8080"
            ```
            """;
    }

    private String getGenericProjectTemplate() {
        return """
            1. Architecture:
            A standard Layered Web Application layout:
            - Client: React client managing dashboard list and tasks.
            - Controller: REST endpoint mappings.
            - DB: Memory database mapping configurations.
            
            2. Database Schema:
            ```sql
            CREATE TABLE tasks (
                id BIGINT AUTO_INCREMENT PRIMARY KEY,
                title VARCHAR(150) NOT NULL,
                completed BOOLEAN DEFAULT FALSE
            );
            ```
            
            3. Entity:
            ```java
            package com.springmentor.entity;
            
            import jakarta.persistence.*;
            
            @Entity
            @Table(name = "tasks")
            public class Task {
                @Id
                @GeneratedValue(strategy = GenerationType.IDENTITY)
                private Long id;
                private String title;
                private boolean completed = false;
                
                // Getters and Setters
            }
            ```
            
            4. DTO:
            ```java
            package com.springmentor.dto;
            
            public record TaskRequest(
                String title
            ) {}
            
            public record TaskResponse(
                Long id,
                String title,
                boolean completed
            ) {}
            ```
            
            5. Repository:
            ```java
            package com.springmentor.repository;
            
            import com.springmentor.entity.Task;
            import org.springframework.data.jpa.repository.JpaRepository;
            import org.springframework.stereotype.Repository;
            
            @Repository
            public interface TaskRepository extends JpaRepository<Task, Long> {}
            ```
            
            6. Service:
            ```java
            package com.springmentor.service;
            
            import com.springmentor.dto.*;
            import com.springmentor.entity.Task;
            import com.springmentor.repository.TaskRepository;
            import org.springframework.stereotype.Service;
            import org.springframework.transaction.annotation.Transactional;
            
            @Service
            @Transactional
            public class TaskService {
                private final TaskRepository taskRepository;
                
                public TaskService(TaskRepository tr) {
                    this.taskRepository = tr;
                }
                
                public TaskResponse create(TaskRequest request) {
                    Task task = new Task();
                    task.setTitle(request.title());
                    task.setCompleted(false);
                    Task saved = taskRepository.save(task);
                    return new TaskResponse(saved.getId(), saved.getTitle(), saved.isCompleted());
                }
            }
            ```
            
            7. Controller:
            ```java
            package com.springmentor.controller;
            
            import com.springmentor.dto.*;
            import com.springmentor.service.TaskService;
            import jakarta.validation.Valid;
            import org.springframework.http.HttpStatus;
            import org.springframework.http.ResponseEntity;
            import org.springframework.web.bind.annotation.*;
            
            @RestController
            @RequestMapping("/api/tasks")
            public class TaskController {
                private final TaskService taskService;
                
                public TaskController(TaskService s) {
                    this.taskService = s;
                }
                
                @PostMapping
                public ResponseEntity<TaskResponse> createTask(@Valid @RequestBody TaskRequest request) {
                    return ResponseEntity.status(HttpStatus.CREATED).body(taskService.create(request));
                }
            }
            ```
            
            8. Security:
            ```java
            @Configuration
            public class SecurityConfig {
                @Bean
                public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
                    http.csrf(csrf -> csrf.disable())
                        .authorizeHttpRequests(auth -> auth
                            .anyRequest().permitAll()
                        );
                    return http.build();
                }
            }
            ```
            
            9. Validation:
            DTO constraints:
            - `@NotBlank(message = "Title is required")`
            
            10. Exception Handling:
            ```java
            @RestControllerAdvice
            public class GlobalExceptionHandler {
                @ExceptionHandler(RuntimeException.class)
                public ResponseEntity<String> handleException(RuntimeException ex) {
                    return ResponseEntity.badRequest().body(ex.getMessage());
                }
            }
            ```
            
            11. Swagger:
            ```java
            @Configuration
            public class OpenApiConfig {
                @Bean
                public OpenAPI customOpenAPI() {
                    return new OpenAPI()
                        .info(new Info().title("Generic Task API").version("1.0.0").description("Task Scheduler APIs"));
                }
            }
            ```
            
            12. React Frontend:
            ```jsx
            import React, { useState, useEffect } from 'react';
            
            export default function TasksDashboard() {
              const [tasks, setTasks] = useState([]);
              
              useEffect(() => {
                fetch('/api/tasks')
                  .then(res => res.json())
                  .then(data => setTasks(data));
              }, []);
              
              return (
                <div className="p-6 bg-slate-900 min-h-screen text-white">
                  <h1 className="text-2xl font-bold mb-4">Tasks Dashboard</h1>
                  <div className="grid gap-2">
                    {tasks.map(task => (
                      <div key={task.id} className="p-3 bg-slate-800 rounded-lg border border-slate-700 flex justify-between items-center">
                        <span>{task.title}</span>
                        <span className="text-xs text-indigo-400">{task.completed ? 'Done' : 'Pending'}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            }
            ```
            
            13. Deployment Guide:
            ```dockerfile
            # Dockerfile
            FROM openjdk:21-jdk-slim
            COPY target/*.jar app.jar
            ENTRYPOINT ["java", "-jar", "/app.jar"]
            ```
            
            Deploy database and app with:
            ```yaml
            # docker-compose.yml
            version: '3.8'
            services:
              app:
                image: task-service:latest
                ports:
                  - "8080:8080"
            ```
            """;
    }

    private String getFallbackInterviewResponse(String prompt) {
        String cleaned = prompt.toLowerCase();
        if (cleaned.contains("hello") || cleaned.contains("start") || cleaned.contains("hi") || cleaned.trim().length() < 10) {
            return """
                1. Evaluation Score:
                N/A - This is the start of the mock interview.
                
                2. Expected Answer:
                N/A
                
                3. Question:
                Explain the difference between `HashMap` and `ConcurrentHashMap` in Java. How does `ConcurrentHashMap` achieve thread safety under the hood in Java 8+?
                
                4. Common Mistakes:
                - Saying that `ConcurrentHashMap` locks the entire map during write operations (which is how `Hashtable` or synchronized maps work).
                - Explaining Java 7 segment locks instead of Java 8 CAS (Compare-And-Swap) and synchronized bin heads.
                
                5. Follow-up Questions:
                - What is the significance of the load factor in `HashMap`?
                - How does red-black tree conversion work in Java 8 HashMap?
                """;
        }
        
        if (cleaned.contains("hashmap") || cleaned.contains("concurrent") || cleaned.contains("thread") || cleaned.contains("lock") || cleaned.contains("cas")) {
            return """
                1. Evaluation Score:
                8/10. Solid understanding of hashmap structures and thread-safety differences. You correctly pointed out that ConcurrentHashMap avoids global locking.
                
                2. Expected Answer:
                `HashMap` is not thread-safe and can lead to race conditions (and infinite loops in pre-Java 8 resize operations). `ConcurrentHashMap` achieves high concurrency thread-safety in Java 8+ by using a bucket-level locking design:
                - It utilizes **CAS (Compare-And-Swap)** operations for inserting new nodes into empty buckets, avoiding locks entirely.
                - It synchronizes only on the **first node (bin head)** of a bucket when updating or removing existing nodes.
                - Reads are stateless and lock-free using `volatile` reads on node values and next pointers.
                
                3. Question:
                Describe how the JVM manages garbage collection. What is the difference between G1 GC and ZGC, and under what workloads would you choose ZGC?
                
                4. Common Mistakes:
                - Confusing minor GC and major GC boundaries.
                - Failing to explain the difference in pause-time guarantees between G1 GC and ZGC.
                
                5. Follow-up Questions:
                - What is a 'stop-the-world' pause and how does ZGC minimize it?
                - Explain the role of the Garbage Collector in memory leak prevention.
                """;
        }
        
        if (cleaned.contains("gc") || cleaned.contains("garbage") || cleaned.contains("zgc") || cleaned.contains("g1") || cleaned.contains("jvm")) {
            return """
                1. Evaluation Score:
                7/10. You explained the heap generations well. However, you missed describing colored pointers and load barriers which are core to ZGC's low-pause performance.
                
                2. Expected Answer:
                JVM garbage collection manages heap memory automatically. 
                - **G1 GC (Garbage-First)** divides the heap into equal-sized regions and performs incremental compaction, targeting a user-defined pause time. It is suitable for applications requiring balanced throughput and latency (pauses typically 100-200ms).
                - **ZGC (Z Garbage Collector)** is a low-latency collector designed to scale to multi-terabyte heaps with pause times under 1ms. It achieves this by performing compaction concurrently with application threads using **colored pointers** and **load barriers**. ZGC should be chosen for ultra-low latency requirements where predictable responsiveness is critical.
                
                3. Question:
                Explain Spring's Bean Lifecycle. What are the key extension points if you want to run custom code during bean creation and destruction?
                
                4. Common Mistakes:
                - Forgetting the distinction between `BeanFactoryPostProcessor` and `BeanPostProcessor`.
                - Mixing up the order of `@PostConstruct` vs custom `initMethod`.
                
                5. Follow-up Questions:
                - How does Spring handle circular dependencies?
                - Explain prototype vs singleton scope lifecycle differences.
                """;
        }
        
        return """
            1. Evaluation Score:
            7.5/10. Good response, showing solid foundational knowledge of the Java framework architecture. Let's dig deeper into microservices scaling.
            
            2. Expected Answer:
            A production-ready microservices design requires clear decoupling, API gateways (like Spring Cloud Gateway) with rate-limiting, and circuit breakers (like Resilience4j). Data consistency across services should be maintained using the Saga Pattern (orchestrator or choreography based) rather than distributed 2PC transactions.
            
            3. Question:
            Explain the difference between optimistic locking and pessimistic locking in JPA/Hibernate. How do you implement optimistic locking, and how does the database handle conflicts?
            
            4. Common Mistakes:
            - Assuming optimistic locking uses database table locks.
            - Not handling `OptimisticLockException` in the service layer code.
            
            5. Follow-up Questions:
            - What is `@Version` annotation and what types does it support?
            - When should you prefer pessimistic write locks in a financial app?
            """;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class GeminiResponse {
        private List<Candidate> candidates;

        @Getter @Setter @NoArgsConstructor @AllArgsConstructor
        @JsonIgnoreProperties(ignoreUnknown = true)
        public static class Candidate {
            private Content content;
        }

        @Getter @Setter @NoArgsConstructor @AllArgsConstructor
        @JsonIgnoreProperties(ignoreUnknown = true)
        public static class Content {
            private List<Part> parts;
        }

        @Getter @Setter @NoArgsConstructor @AllArgsConstructor
        @JsonIgnoreProperties(ignoreUnknown = true)
        public static class Part {
            private String text;
        }
    }
}

package com.springmentor.util;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.springmentor.entity.QuizQuestion;
import com.springmentor.entity.RoadmapTopic;
import com.springmentor.entity.practice.Customer;
import com.springmentor.entity.practice.Product;
import com.springmentor.entity.practice.PurchaseOrder;
import com.springmentor.repository.QuizQuestionRepository;
import com.springmentor.repository.RoadmapTopicRepository;
import com.springmentor.entity.User;
import com.springmentor.entity.Role;
import com.springmentor.repository.UserRepository;
import com.springmentor.repository.practice.CustomerRepository;
import com.springmentor.repository.practice.ProductRepository;
import com.springmentor.repository.practice.PurchaseOrderRepository;
import lombok.Getter;
import lombok.Setter;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import java.io.InputStream;
import java.time.LocalDate;
import java.util.List;

@Component
public class RoadmapSeeder implements ApplicationRunner {

    private static final Logger logger = LoggerFactory.getLogger(RoadmapSeeder.class);

    @Autowired
    private RoadmapTopicRepository roadmapTopicRepository;

    @Autowired
    private QuizQuestionRepository quizQuestionRepository;

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private PurchaseOrderRepository purchaseOrderRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Override
    public void run(ApplicationArguments args) throws Exception {
        seedUsers();
        seedRoadmaps();
        seedPracticeData();
    }

    private void seedUsers() {
        if (userRepository.count() == 0) {
            logger.info("Seeding default user...");
            User defaultUser = User.builder()
                    .username("user")
                    .email("user@example.com")
                    .password(passwordEncoder.encode("password123"))
                    .role(Role.ROLE_USER)
                    .build();
            userRepository.save(defaultUser);
            logger.info("Successfully seeded default user: user / password123");
        }
    }

    private void seedRoadmaps() {
        logger.info("Seeding/updating syllabus data...");

        // 1. Seed Java Roadmap
        try (InputStream is = getClass().getResourceAsStream("/java_roadmap.json")) {
            if (is != null) {
                List<TopicSeedDto> topics = objectMapper.readValue(is, new TypeReference<List<TopicSeedDto>>() {});
                saveSeedTopics(topics);
                logger.info("Successfully seeded/updated Java roadmap.");
            } else {
                logger.error("Could not find java_roadmap.json in classpath.");
            }
        } catch (Exception e) {
            logger.error("Failed to seed Java roadmap: " + e.getMessage(), e);
        }

        // 2. Seed Spring Boot Roadmap
        try (InputStream is = getClass().getResourceAsStream("/springboot_roadmap.json")) {
            if (is != null) {
                List<TopicSeedDto> topics = objectMapper.readValue(is, new TypeReference<List<TopicSeedDto>>() {});
                saveSeedTopics(topics);
                logger.info("Successfully seeded/updated Spring Boot roadmap.");
            } else {
                logger.error("Could not find springboot_roadmap.json in classpath.");
            }
        } catch (Exception e) {
            logger.error("Failed to seed Spring Boot roadmap: " + e.getMessage(), e);
        }
    }

    private void saveSeedTopics(List<TopicSeedDto> seedDtos) {
        for (TopicSeedDto dto : seedDtos) {
            java.util.Optional<RoadmapTopic> existingTopicOpt = roadmapTopicRepository.findByTitleAndSyllabusType(dto.getTitle(), dto.getSyllabusType());
            RoadmapTopic topic;
            
            if (existingTopicOpt.isPresent()) {
                topic = existingTopicOpt.get();
                topic.setLevel(dto.getLevel());
                topic.setSequence(dto.getSequence());
                topic.setExplanation(dto.getExplanation() != null ? dto.getExplanation() : dto.getTheory());
                topic.setRealWorldExample(dto.getRealWorldExample() != null ? dto.getRealWorldExample() : dto.getVisualExplanation());
                topic.setFlowDiagram(dto.getFlowDiagram());
                topic.setCodeExample(dto.getCodeExample());
                topic.setInterviewQuestions(dto.getInterviewQuestions());
                topic.setPracticeExercises(dto.getPracticeExercises());
                topic.setAssignments(dto.getAssignments());
                topic.setMiniProject(dto.getMiniProject());
            } else {
                topic = RoadmapTopic.builder()
                        .title(dto.getTitle())
                        .syllabusType(dto.getSyllabusType())
                        .level(dto.getLevel())
                        .sequence(dto.getSequence())
                        .explanation(dto.getExplanation() != null ? dto.getExplanation() : dto.getTheory())
                        .realWorldExample(dto.getRealWorldExample() != null ? dto.getRealWorldExample() : dto.getVisualExplanation())
                        .flowDiagram(dto.getFlowDiagram())
                        .codeExample(dto.getCodeExample())
                        .interviewQuestions(dto.getInterviewQuestions())
                        .practiceExercises(dto.getPracticeExercises())
                        .assignments(dto.getAssignments())
                        .miniProject(dto.getMiniProject())
                        .build();
            }

            RoadmapTopic savedTopic = roadmapTopicRepository.save(topic);

            // Re-seed associated quizzes if present
            // Delete existing questions for this topic to prevent duplicates
            List<QuizQuestion> existingQuestions = quizQuestionRepository.findByTopicId(savedTopic.getId());
            if (!existingQuestions.isEmpty()) {
                quizQuestionRepository.deleteAll(existingQuestions);
            }

            if (dto.getQuizzes() != null && !dto.getQuizzes().isEmpty()) {
                for (QuizSeedDto quizDto : dto.getQuizzes()) {
                    QuizQuestion question = QuizQuestion.builder()
                            .topic(savedTopic)
                            .questionText(quizDto.getQuestionText())
                            .optionA(quizDto.getOptionA())
                            .optionB(quizDto.getOptionB())
                            .optionC(quizDto.getOptionC())
                            .optionD(quizDto.getOptionD())
                            .correctOption(quizDto.getCorrectOption())
                            .explanation(quizDto.getExplanation())
                            .build();
                    quizQuestionRepository.save(question);
                }
            }
        }
    }

    private void seedPracticeData() {
        if (customerRepository.count() > 0) {
            logger.info("Practice data already seeded. Skipping.");
            return;
        }

        logger.info("Seeding Hibernate practice data...");

        // Customers
        Customer c1 = Customer.builder().name("Alice").email("alice@gmail.com").city("New York").build();
        Customer c2 = Customer.builder().name("Bob").email("bob@yahoo.com").city("Los Angeles").build();
        Customer c3 = Customer.builder().name("Charlie").email("charlie@outlook.com").city("Chicago").build();
        customerRepository.saveAll(List.of(c1, c2, c3));

        // Products
        Product p1 = Product.builder().name("Laptop").price(1200.00).category("Electronics").build();
        Product p2 = Product.builder().name("Smartphone").price(800.00).category("Electronics").build();
        Product p3 = Product.builder().name("Headphones").price(150.00).category("Audio").build();
        productRepository.saveAll(List.of(p1, p2, p3));

        // Purchase Orders
        PurchaseOrder o1 = PurchaseOrder.builder().customer(c1).orderDate(LocalDate.of(2026, 6, 1)).amount(1200.00).build();
        PurchaseOrder o2 = PurchaseOrder.builder().customer(c2).orderDate(LocalDate.of(2026, 6, 5)).amount(150.00).build();
        PurchaseOrder o3 = PurchaseOrder.builder().customer(c1).orderDate(LocalDate.of(2026, 6, 10)).amount(150.00).build();
        purchaseOrderRepository.saveAll(List.of(o1, o2, o3));

        logger.info("Successfully seeded Hibernate practice database tables.");
    }

    // Temporary static classes for JSON mappings
    @Getter
    @Setter
    public static class TopicSeedDto {
        private String title;
        private String syllabusType;
        private Integer level;
        private Integer sequence;
        private String explanation;
        private String theory; // alias
        private String realWorldExample;
        private String visualExplanation; // alias
        private String flowDiagram;
        private String codeExample;
        private String interviewQuestions;
        private String practiceExercises;
        private String assignments;
        private String miniProject;
        private List<QuizSeedDto> quizzes;
    }

    @Getter
    @Setter
    public static class QuizSeedDto {
        private String questionText;
        private String optionA;
        private String optionB;
        private String optionC;
        private String optionD;
        private String correctOption;
        private String explanation;
    }
}

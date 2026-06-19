package com.springmentor;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cache.annotation.EnableCaching;

@SpringBootApplication
@EnableCaching
public class SpringMentorApplication {

    public static void main(String[] args) {
        SpringApplication.run(SpringMentorApplication.class, args);
    }
}

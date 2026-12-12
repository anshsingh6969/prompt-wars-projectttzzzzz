package com.mediscope;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class MediscopeApplication {
    public static void main(String[] args) {
        SpringApplication.run(MediscopeApplication.class, args);
    }
}

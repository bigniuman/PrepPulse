package com.preppulse;

import com.preppulse.config.StorageProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;

@SpringBootApplication
@EnableConfigurationProperties(StorageProperties.class)
public class PrepPulseApplication {

    public static void main(String[] args) {
        SpringApplication.run(PrepPulseApplication.class, args);
    }
}

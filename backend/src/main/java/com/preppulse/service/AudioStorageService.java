package com.preppulse.service;

import org.springframework.core.io.Resource;
import org.springframework.web.multipart.MultipartFile;

public interface AudioStorageService {
    String store(MultipartFile file);
    String storeBytes(byte[] bytes, String extension);
    Resource loadAsResource(String filename);
    String resolveMediaType(String filename);
    void deleteQuietly(String filename);
}

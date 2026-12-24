package com.preppulse.service;

import com.preppulse.config.StorageProperties;
import com.preppulse.exception.BadRequestException;
import com.preppulse.exception.ResourceNotFoundException;
import jakarta.annotation.PostConstruct;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
public class LocalAudioStorageService implements AudioStorageService {

    private static final Set<String> ALLOWED_EXTENSIONS = Set.of(
            ".m4a", ".mp3", ".wav", ".webm", ".ogg", ".aac", ".3gp", ".mp4"
    );

    private final StorageProperties properties;
    private Path rootLocation;

    public LocalAudioStorageService(StorageProperties properties) {
        this.properties = properties;
    }

    @PostConstruct
    public void init() {
        this.rootLocation = Paths.get(properties.getUploadDir()).toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.rootLocation);
        } catch (IOException ex) {
            throw new IllegalStateException("Could not initialize audio upload directory: " + rootLocation, ex);
        }
    }

    @Override
    public String store(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Audio file is empty.");
        }
        if (file.getSize() > properties.getMaxAudioBytes()) {
            throw new BadRequestException("Audio file exceeds maximum size of 10 MB.");
        }

        String extension = detectExtension(file.getOriginalFilename(), file.getContentType());
        if (!ALLOWED_EXTENSIONS.contains(extension)) {
            throw new BadRequestException("Unsupported audio format. Allowed: m4a, mp3, wav, webm, ogg, aac.");
        }

        String filename = UUID.randomUUID() + extension;
        Path destination = this.rootLocation.resolve(filename).normalize();
        if (!destination.startsWith(this.rootLocation)) {
            throw new BadRequestException("Invalid audio storage path.");
        }

        try (InputStream in = file.getInputStream()) {
            Files.copy(in, destination, StandardCopyOption.REPLACE_EXISTING);
            return filename;
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to store audio file.", ex);
        }
    }

    @Override
    public String storeBytes(byte[] bytes, String extension) {
        String safeExt = extension.startsWith(".") ? extension.toLowerCase(Locale.ROOT) : "." + extension.toLowerCase(Locale.ROOT);
        if (!ALLOWED_EXTENSIONS.contains(safeExt)) {
            safeExt = ".wav";
        }
        String filename = "sample-" + UUID.randomUUID() + safeExt;
        Path destination = this.rootLocation.resolve(filename).normalize();
        try {
            Files.write(destination, bytes);
            return filename;
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to store generated audio bytes.", ex);
        }
    }

    @Override
    public Resource loadAsResource(String filename) {
        if (filename == null || filename.isBlank()
                || filename.contains("..") || filename.contains("/") || filename.contains("\\")) {
            throw new BadRequestException("Invalid audio filename.");
        }
        Path filePath = this.rootLocation.resolve(filename).normalize();
        if (!filePath.startsWith(this.rootLocation) || !Files.exists(filePath) || !Files.isRegularFile(filePath)) {
            throw new ResourceNotFoundException("Audio recording not found.");
        }
        try {
            Resource resource = new UrlResource(filePath.toUri());
            if (!resource.exists() || !resource.isReadable()) {
                throw new ResourceNotFoundException("Audio recording is unreadable.");
            }
            return resource;
        } catch (MalformedURLException ex) {
            throw new ResourceNotFoundException("Audio recording not found.");
        }
    }

    @Override
    public String resolveMediaType(String filename) {
        String lower = filename == null ? "" : filename.toLowerCase(Locale.ROOT);
        if (lower.endsWith(".m4a") || lower.endsWith(".mp4")) return "audio/mp4";
        if (lower.endsWith(".mp3")) return "audio/mpeg";
        if (lower.endsWith(".wav")) return "audio/wav";
        if (lower.endsWith(".webm")) return "audio/webm";
        if (lower.endsWith(".ogg")) return "audio/ogg";
        if (lower.endsWith(".aac")) return "audio/aac";
        if (lower.endsWith(".3gp")) return "audio/3gpp";
        return "application/octet-stream";
    }

    @Override
    public void deleteQuietly(String filename) {
        if (filename == null || filename.isBlank() || filename.contains("..")) return;
        try {
            Path filePath = this.rootLocation.resolve(filename).normalize();
            if (filePath.startsWith(this.rootLocation)) {
                Files.deleteIfExists(filePath);
            }
        } catch (IOException ignored) {
        }
    }

    private String detectExtension(String originalFilename, String contentType) {
        if (originalFilename != null && originalFilename.contains(".")) {
            String ext = originalFilename.substring(originalFilename.lastIndexOf('.')).toLowerCase(Locale.ROOT);
            if (ALLOWED_EXTENSIONS.contains(ext)) {
                return ext;
            }
        }
        if (contentType != null) {
            String ct = contentType.toLowerCase(Locale.ROOT);
            if (ct.contains("wav")) return ".wav";
            if (ct.contains("mpeg") || ct.contains("mp3")) return ".mp3";
            if (ct.contains("webm")) return ".webm";
            if (ct.contains("ogg")) return ".ogg";
            if (ct.contains("aac")) return ".aac";
            if (ct.contains("mp4") || ct.contains("m4a")) return ".m4a";
        }
        return ".m4a";
    }
}

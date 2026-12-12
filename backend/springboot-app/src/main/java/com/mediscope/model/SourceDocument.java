package com.mediscope.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Document(collection = "sources")
@CompoundIndex(name = "inv_user_src_idx", def = "{'investigationId': 1, 'userId': 1}")
public class SourceDocument {
    @Id
    private String id;
    private String investigationId;
    private String userId;
    private String title;
    private String url;
    private String domain;
    private List<String> authors = new ArrayList<>();
    private String publicationDate;
    private Instant retrievedAt = Instant.now();
    private String publicationType;
    private String abstractText;
    private String extractedText;
    private String extractionStatus;
    private String sourceReliabilityAssessment;
    private String limitations;
    private String errorMessage;
    private String tinyfishRunId;

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getInvestigationId() { return investigationId; }
    public void setInvestigationId(String investigationId) { this.investigationId = investigationId; }
    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getUrl() { return url; }
    public void setUrl(String url) { this.url = url; }
    public String getDomain() { return domain; }
    public void setDomain(String domain) { this.domain = domain; }
    public List<String> getAuthors() { return authors; }
    public void setAuthors(List<String> authors) { this.authors = authors; }
    public String getPublicationDate() { return publicationDate; }
    public void setPublicationDate(String publicationDate) { this.publicationDate = publicationDate; }
    public Instant getRetrievedAt() { return retrievedAt; }
    public void setRetrievedAt(Instant retrievedAt) { this.retrievedAt = retrievedAt; }
    public String getPublicationType() { return publicationType; }
    public void setPublicationType(String publicationType) { this.publicationType = publicationType; }
    public String getAbstractText() { return abstractText; }
    public void setAbstractText(String abstractText) { this.abstractText = abstractText; }
    public String getExtractedText() { return extractedText; }
    public void setExtractedText(String extractedText) { this.extractedText = extractedText; }
    public String getExtractionStatus() { return extractionStatus; }
    public void setExtractionStatus(String extractionStatus) { this.extractionStatus = extractionStatus; }
    public String getSourceReliabilityAssessment() { return sourceReliabilityAssessment; }
    public void setSourceReliabilityAssessment(String sourceReliabilityAssessment) { this.sourceReliabilityAssessment = sourceReliabilityAssessment; }
    public String getLimitations() { return limitations; }
    public void setLimitations(String limitations) { this.limitations = limitations; }
    public String getErrorMessage() { return errorMessage; }
    public void setErrorMessage(String errorMessage) { this.errorMessage = errorMessage; }
    public String getTinyfishRunId() { return tinyfishRunId; }
    public void setTinyfishRunId(String tinyfishRunId) { this.tinyfishRunId = tinyfishRunId; }
}

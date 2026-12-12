package com.mediscope.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Document(collection = "reports")
public class ResearchReportDocument {
    @Id
    private String id;

    @Indexed(unique = true)
    private String investigationId;

    @Indexed
    private String userId;

    private String title;
    private String researchQuestion;
    private String researchDate;
    private ResearchMode mode;
    private String methodology;
    private int sourcesSearchedCount;
    private List<Map<String, Object>> keyFindings = new ArrayList<>();
    private List<Map<String, Object>> supportingEvidence = new ArrayList<>();
    private List<Map<String, Object>> contradictingEvidence = new ArrayList<>();
    private List<Map<String, Object>> mixedOrInconclusiveEvidence = new ArrayList<>();
    private String studyComparison;
    private List<Map<String, Object>> contradictions = new ArrayList<>();
    private List<String> limitations = new ArrayList<>();
    private List<String> uncertainties = new ArrayList<>();
    private String finalSummary;
    private List<Map<String, Object>> references = new ArrayList<>();
    private String disclaimer;
    private Instant generatedAt = Instant.now();

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getInvestigationId() { return investigationId; }
    public void setInvestigationId(String investigationId) { this.investigationId = investigationId; }
    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getResearchQuestion() { return researchQuestion; }
    public void setResearchQuestion(String researchQuestion) { this.researchQuestion = researchQuestion; }
    public String getResearchDate() { return researchDate; }
    public void setResearchDate(String researchDate) { this.researchDate = researchDate; }
    public ResearchMode getMode() { return mode; }
    public void setMode(ResearchMode mode) { this.mode = mode; }
    public String getMethodology() { return methodology; }
    public void setMethodology(String methodology) { this.methodology = methodology; }
    public int getSourcesSearchedCount() { return sourcesSearchedCount; }
    public void setSourcesSearchedCount(int sourcesSearchedCount) { this.sourcesSearchedCount = sourcesSearchedCount; }
    public List<Map<String, Object>> getKeyFindings() { return keyFindings; }
    public void setKeyFindings(List<Map<String, Object>> keyFindings) { this.keyFindings = keyFindings; }
    public List<Map<String, Object>> getSupportingEvidence() { return supportingEvidence; }
    public void setSupportingEvidence(List<Map<String, Object>> supportingEvidence) { this.supportingEvidence = supportingEvidence; }
    public List<Map<String, Object>> getContradictingEvidence() { return contradictingEvidence; }
    public void setContradictingEvidence(List<Map<String, Object>> contradictingEvidence) { this.contradictingEvidence = contradictingEvidence; }
    public List<Map<String, Object>> getMixedOrInconclusiveEvidence() { return mixedOrInconclusiveEvidence; }
    public void setMixedOrInconclusiveEvidence(List<Map<String, Object>> mixedOrInconclusiveEvidence) { this.mixedOrInconclusiveEvidence = mixedOrInconclusiveEvidence; }
    public String getStudyComparison() { return studyComparison; }
    public void setStudyComparison(String studyComparison) { this.studyComparison = studyComparison; }
    public List<Map<String, Object>> getContradictions() { return contradictions; }
    public void setContradictions(List<Map<String, Object>> contradictions) { this.contradictions = contradictions; }
    public List<String> getLimitations() { return limitations; }
    public void setLimitations(List<String> limitations) { this.limitations = limitations; }
    public List<String> getUncertainties() { return uncertainties; }
    public void setUncertainties(List<String> uncertainties) { this.uncertainties = uncertainties; }
    public String getFinalSummary() { return finalSummary; }
    public void setFinalSummary(String finalSummary) { this.finalSummary = finalSummary; }
    public List<Map<String, Object>> getReferences() { return references; }
    public void setReferences(List<Map<String, Object>> references) { this.references = references; }
    public String getDisclaimer() { return disclaimer; }
    public void setDisclaimer(String disclaimer) { this.disclaimer = disclaimer; }
    public Instant getGeneratedAt() { return generatedAt; }
    public void setGeneratedAt(Instant generatedAt) { this.generatedAt = generatedAt; }
}

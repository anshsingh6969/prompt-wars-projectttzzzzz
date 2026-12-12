package com.mediscope.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Document(collection = "investigations")
@CompoundIndex(name = "user_created_idx", def = "{'userId': 1, 'createdAt': -1}")
public class InvestigationDocument {
    @Id
    private String id;

    @Indexed
    private String userId;

    private String title;
    private String question;
    private List<String> objectives = new ArrayList<>();
    private List<String> comparisonTargets = new ArrayList<>();
    private ResearchMode mode = ResearchMode.QUICK_DISCOVERY;
    private InvestigationStatus status = InvestigationStatus.QUEUED;
    private String currentStage = "Queued for laboratory dispatch";
    private int progressPercent = 0;
    private int sourcesCollectedCount = 0;
    private int sourcesTargetCount = 4;
    private int evidenceCount = 0;
    private int contradictionCount = 0;
    private String celeryTaskId;
    private String errorMessage;
    private String partialCompletionNote;
    private Map<String, String> activeAgents = new HashMap<>();
    private Map<String, Object> researchPlan = new HashMap<>();
    private Instant createdAt = Instant.now();
    private Instant updatedAt = Instant.now();
    private Instant completedAt;

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getQuestion() { return question; }
    public void setQuestion(String question) { this.question = question; }
    public List<String> getObjectives() { return objectives; }
    public void setObjectives(List<String> objectives) { this.objectives = objectives; }
    public List<String> getComparisonTargets() { return comparisonTargets; }
    public void setComparisonTargets(List<String> comparisonTargets) { this.comparisonTargets = comparisonTargets; }
    public ResearchMode getMode() { return mode; }
    public void setMode(ResearchMode mode) { this.mode = mode; }
    public InvestigationStatus getStatus() { return status; }
    public void setStatus(InvestigationStatus status) { this.status = status; }
    public String getCurrentStage() { return currentStage; }
    public void setCurrentStage(String currentStage) { this.currentStage = currentStage; }
    public int getProgressPercent() { return progressPercent; }
    public void setProgressPercent(int progressPercent) { this.progressPercent = progressPercent; }
    public int getSourcesCollectedCount() { return sourcesCollectedCount; }
    public void setSourcesCollectedCount(int sourcesCollectedCount) { this.sourcesCollectedCount = sourcesCollectedCount; }
    public int getSourcesTargetCount() { return sourcesTargetCount; }
    public void setSourcesTargetCount(int sourcesTargetCount) { this.sourcesTargetCount = sourcesTargetCount; }
    public int getEvidenceCount() { return evidenceCount; }
    public void setEvidenceCount(int evidenceCount) { this.evidenceCount = evidenceCount; }
    public int getContradictionCount() { return contradictionCount; }
    public void setContradictionCount(int contradictionCount) { this.contradictionCount = contradictionCount; }
    public String getCeleryTaskId() { return celeryTaskId; }
    public void setCeleryTaskId(String celeryTaskId) { this.celeryTaskId = celeryTaskId; }
    public String getErrorMessage() { return errorMessage; }
    public void setErrorMessage(String errorMessage) { this.errorMessage = errorMessage; }
    public String getPartialCompletionNote() { return partialCompletionNote; }
    public void setPartialCompletionNote(String partialCompletionNote) { this.partialCompletionNote = partialCompletionNote; }
    public Map<String, String> getActiveAgents() { return activeAgents; }
    public void setActiveAgents(Map<String, String> activeAgents) { this.activeAgents = activeAgents; }
    public Map<String, Object> getResearchPlan() { return researchPlan; }
    public void setResearchPlan(Map<String, Object> researchPlan) { this.researchPlan = researchPlan; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
    public Instant getCompletedAt() { return completedAt; }
    public void setCompletedAt(Instant completedAt) { this.completedAt = completedAt; }
}

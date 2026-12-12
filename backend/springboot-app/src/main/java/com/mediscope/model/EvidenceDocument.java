package com.mediscope.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.mapping.Document;

import java.util.ArrayList;
import java.util.List;

@Document(collection = "evidence")
@CompoundIndex(name = "inv_user_ev_idx", def = "{'investigationId': 1, 'userId': 1, 'classification': 1}")
public class EvidenceDocument {
    @Id
    private String id;
    private String investigationId;
    private String userId;
    private String sourceId;
    private String sourceTitle;
    private String sourceUrl;
    private String claim;
    private String supportingPassage;
    private String studyType;
    private String population;
    private String sampleSize;
    private List<String> interventions = new ArrayList<>();
    private List<String> comparators = new ArrayList<>();
    private String outcomes;
    private boolean isCausal;
    private EvidenceClassification classification = EvidenceClassification.INCONCLUSIVE;
    private List<String> limitations = new ArrayList<>();
    private String reliabilityNote;
    private String rubricExplanation;

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getInvestigationId() { return investigationId; }
    public void setInvestigationId(String investigationId) { this.investigationId = investigationId; }
    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }
    public String getSourceId() { return sourceId; }
    public void setSourceId(String sourceId) { this.sourceId = sourceId; }
    public String getSourceTitle() { return sourceTitle; }
    public void setSourceTitle(String sourceTitle) { this.sourceTitle = sourceTitle; }
    public String getSourceUrl() { return sourceUrl; }
    public void setSourceUrl(String sourceUrl) { this.sourceUrl = sourceUrl; }
    public String getClaim() { return claim; }
    public void setClaim(String claim) { this.claim = claim; }
    public String getSupportingPassage() { return supportingPassage; }
    public void setSupportingPassage(String supportingPassage) { this.supportingPassage = supportingPassage; }
    public String getStudyType() { return studyType; }
    public void setStudyType(String studyType) { this.studyType = studyType; }
    public String getPopulation() { return population; }
    public void setPopulation(String population) { this.population = population; }
    public String getSampleSize() { return sampleSize; }
    public void setSampleSize(String sampleSize) { this.sampleSize = sampleSize; }
    public List<String> getInterventions() { return interventions; }
    public void setInterventions(List<String> interventions) { this.interventions = interventions; }
    public List<String> getComparators() { return comparators; }
    public void setComparators(List<String> comparators) { this.comparators = comparators; }
    public String getOutcomes() { return outcomes; }
    public void setOutcomes(String outcomes) { this.outcomes = outcomes; }
    public boolean isCausal() { return isCausal; }
    public void setCausal(boolean causal) { isCausal = causal; }
    public EvidenceClassification getClassification() { return classification; }
    public void setClassification(EvidenceClassification classification) { this.classification = classification; }
    public List<String> getLimitations() { return limitations; }
    public void setLimitations(List<String> limitations) { this.limitations = limitations; }
    public String getReliabilityNote() { return reliabilityNote; }
    public void setReliabilityNote(String reliabilityNote) { this.reliabilityNote = reliabilityNote; }
    public String getRubricExplanation() { return rubricExplanation; }
    public void setRubricExplanation(String rubricExplanation) { this.rubricExplanation = rubricExplanation; }
}

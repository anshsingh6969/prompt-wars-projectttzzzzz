package com.mediscope.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "bookmarks")
@CompoundIndex(name = "user_inv_bm_idx", def = "{'userId': 1, 'investigationId': 1}", unique = true)
public class BookmarkDocument {
    @Id
    private String id;
    private String userId;
    private String investigationId;
    private String investigationTitle;
    private String category;
    private String collectionName;
    private String notes;
    private Instant createdAt = Instant.now();

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }
    public String getInvestigationId() { return investigationId; }
    public void setInvestigationId(String investigationId) { this.investigationId = investigationId; }
    public String getInvestigationTitle() { return investigationTitle; }
    public void setInvestigationTitle(String investigationTitle) { this.investigationTitle = investigationTitle; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public String getCollectionName() { return collectionName; }
    public void setCollectionName(String collectionName) { this.collectionName = collectionName; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}

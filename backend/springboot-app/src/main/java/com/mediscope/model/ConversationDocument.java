package com.mediscope.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Document(collection = "conversations")
@CompoundIndex(name = "inv_user_conv_idx", def = "{'investigationId': 1, 'userId': 1}")
public class ConversationDocument {
    @Id
    private String id;
    private String investigationId;
    private String userId;
    private String role; // USER | ASSISTANT
    private String content;
    private List<Map<String, Object>> citations = new ArrayList<>();
    private String uncertaintyNote;
    private Instant createdAt = Instant.now();

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getInvestigationId() { return investigationId; }
    public void setInvestigationId(String investigationId) { this.investigationId = investigationId; }
    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }
    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }
    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }
    public List<Map<String, Object>> getCitations() { return citations; }
    public void setCitations(List<Map<String, Object>> citations) { this.citations = citations; }
    public String getUncertaintyNote() { return uncertaintyNote; }
    public void setUncertaintyNote(String uncertaintyNote) { this.uncertaintyNote = uncertaintyNote; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}

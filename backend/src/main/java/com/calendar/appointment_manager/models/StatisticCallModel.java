package com.calendar.appointment_manager.models;

import jakarta.persistence.*;

@Entity
@Table(name = "Statistic_Call") // NO SCHEMA!
public class StatisticCallModel {

    @Id
    @Column(name = "CallID", nullable = false)
    private Integer callID;

    @Column(name = "DID")
    private String did;

    // --- Getters & Setters ---
    public Integer getCallID() { return callID; }
    public void setCallID(Integer callID) { this.callID = callID; }

    public String getDid() { return did; }
    public void setDid(String did) { this.did = did; }
}

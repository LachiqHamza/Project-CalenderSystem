package com.calendar.appointment_manager.models;

import jakarta.persistence.*;
import java.util.List;

@Entity
@Table(name = "Statistic_Agent")
public class StatisticAgentModel {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "StatAgendID")
    private Integer id;

    @Column(name = "inbound")
    private boolean inbound;

    @Column(name = "diversionOnBusy")
    private boolean diversionOnBusy;

    @Column(name = "diversionOnNoAnswer")
    private boolean diversionOnNoAnswer;

    @Column(name = "diversionOnAgentPaused")
    private boolean diversionOnAgentPaused;

    @Column(name = "overflowNoMember")
    private boolean overflowNoMember;

    @Column(name = "agentDisconnected")
    private boolean agentDisconnected;

    // ✅ Correct One-to-Many mapping with AppointmentModel
    @OneToMany(mappedBy = "statAgent", fetch = FetchType.LAZY, cascade = CascadeType.ALL)
    private List<AppointmentModel> appointments;

    // Getters and Setters

    public Integer getId() {
        return id;
    }


    public boolean isInbound() {
        return inbound;
    }

    public void setInbound(boolean inbound) {
        this.inbound = inbound;
    }

    public boolean isDiversionOnBusy() {
        return diversionOnBusy;
    }

    public void setDiversionOnBusy(boolean diversionOnBusy) {
        this.diversionOnBusy = diversionOnBusy;
    }

    public boolean isDiversionOnNoAnswer() {
        return diversionOnNoAnswer;
    }

    public void setDiversionOnNoAnswer(boolean diversionOnNoAnswer) {
        this.diversionOnNoAnswer = diversionOnNoAnswer;
    }

    public boolean isDiversionOnAgentPaused() {
        return diversionOnAgentPaused;
    }

    public void setDiversionOnAgentPaused(boolean diversionOnAgentPaused) {
        this.diversionOnAgentPaused = diversionOnAgentPaused;
    }

    public boolean isOverflowNoMember() {
        return overflowNoMember;
    }

    public void setOverflowNoMember(boolean overflowNoMember) {
        this.overflowNoMember = overflowNoMember;
    }

    public boolean isAgentDisconnected() {
        return agentDisconnected;
    }

    public void setAgentDisconnected(boolean agentDisconnected) {
        this.agentDisconnected = agentDisconnected;
    }

    public List<AppointmentModel> getAppointments() {
        return appointments;
    }

    public void setAppointments(List<AppointmentModel> appointments) {
        this.appointments = appointments;
    }
}

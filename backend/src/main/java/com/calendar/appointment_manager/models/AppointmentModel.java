package com.calendar.appointment_manager.models;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "Statistic_Appointment") // NO SCHEMA!
public class AppointmentModel {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "StatsAppointmentID", nullable = false, updatable = false)
    private Integer id;

    @Column(name = "ListID", nullable = false)
    private Integer listID;

    @Column(name = "ContactID", nullable = false)
    private Integer contactID;

    @Column(name = "CallID", nullable = false)
    private Integer callID;

    @Column(name = "AgentID", nullable = false)
    private Integer agentID;

    @Column(name = "AppointmentTimeUTC", nullable = false)
    private LocalDateTime appointmentTimeUTC;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(
            name = "AgentID",
            referencedColumnName = "StatAgendID",
            insertable = false,
            updatable = false
    )
    private StatisticAgentModel statAgent;

    @Column(name = "AppointmentOnlyForAgent", nullable = false)
    private Boolean appointmentOnlyForAgent = false;

    @Column(name = "AppointmentMessage")
    private String appointmentMessage;

    @Column(name = "AppointmentAckMessage")
    private String appointmentAckMessage;

    @Column(name = "Importance")
    private Integer importance;

    @Column(name = "CallResult")
    private Integer callResult;

    @Column(name = "CallSubResult")
    private Integer callSubResult;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(
            name = "CallID",
            referencedColumnName = "CallID",
            insertable = false,
            updatable = false
    )
    private StatisticCallModel statisticCall;

    public AppointmentModel() {}

    // --- Getters & Setters ---
    public Integer getId() { return id; }
    public void setId(Integer id) { this.id = id; }

    public Integer getListID() { return listID; }
    public void setListID(Integer listID) { this.listID = listID; }

    public Integer getContactID() { return contactID; }
    public void setContactID(Integer contactID) { this.contactID = contactID; }

    public Integer getCallID() { return callID; }
    public void setCallID(Integer callID) { this.callID = callID; }

    public Integer getAgentID() { return agentID; }
    public void setAgentID(Integer agentID) { this.agentID = agentID; }

    public LocalDateTime getAppointmentTimeUTC() { return appointmentTimeUTC; }
    public void setAppointmentTimeUTC(LocalDateTime appointmentTimeUTC) { this.appointmentTimeUTC = appointmentTimeUTC; }

    public StatisticAgentModel getStatAgent() { return statAgent; }
    public void setStatAgent(StatisticAgentModel statAgent) { this.statAgent = statAgent; }

    public Boolean getAppointmentOnlyForAgent() { return appointmentOnlyForAgent; }
    public void setAppointmentOnlyForAgent(Boolean appointmentOnlyForAgent) { this.appointmentOnlyForAgent = appointmentOnlyForAgent; }

    public String getAppointmentMessage() { return appointmentMessage; }
    public void setAppointmentMessage(String appointmentMessage) { this.appointmentMessage = appointmentMessage; }

    public String getAppointmentAckMessage() { return appointmentAckMessage; }
    public void setAppointmentAckMessage(String appointmentAckMessage) { this.appointmentAckMessage = appointmentAckMessage; }

    public Integer getImportance() { return importance; }
    public void setImportance(Integer importance) { this.importance = importance; }

    public Integer getCallResult() { return callResult; }
    public void setCallResult(Integer callResult) { this.callResult = callResult; }

    public Integer getCallSubResult() { return callSubResult; }
    public void setCallSubResult(Integer callSubResult) { this.callSubResult = callSubResult; }

    public StatisticCallModel getStatisticCall() { return statisticCall; }
    public void setStatisticCall(StatisticCallModel statisticCall) { this.statisticCall = statisticCall; }

    @Override
    public String toString() {
        return "AppointmentModel{" +
                "id=" + id +
                ", listID=" + listID +
                ", agentID=" + agentID +
                '}';
    }
}

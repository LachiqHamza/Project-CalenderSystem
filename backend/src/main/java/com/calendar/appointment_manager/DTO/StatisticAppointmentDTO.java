package com.calendar.appointment_manager.DTO;

import java.time.LocalDateTime;

public class StatisticAppointmentDTO {

    private final Integer agentID;
    private Integer id;
    private Integer listID;
    private Integer callID;
    private LocalDateTime appointmentTimeUTC;
    private String appointmentMessage;
    private Integer importance;

    public StatisticAppointmentDTO(
            Integer id,
            Integer listID,
            Integer callID,
            LocalDateTime appointmentTimeUTC,
            String appointmentMessage,
            Integer importance,
            Integer agentID
    ) {
        this.id = id;
        this.listID = listID;
        this.callID = callID;
        this.appointmentTimeUTC = appointmentTimeUTC;
        this.appointmentMessage = appointmentMessage;
        this.importance = importance;
        this.agentID = agentID;
    }

    // --- Getters & Setters ---
    public Integer getId() { return id; }
    public void setId(Integer id) { this.id = id; }

    public Integer getListID() { return listID; }
    public void setListID(Integer listID) { this.listID = listID; }

    public Integer getCallID() { return callID; }
    public void setCallID(Integer callID) { this.callID = callID; }

    public LocalDateTime getAppointmentTimeUTC() { return appointmentTimeUTC; }
    public void setAppointmentTimeUTC(LocalDateTime appointmentTimeUTC) { this.appointmentTimeUTC = appointmentTimeUTC; }

    public String getAppointmentMessage() { return appointmentMessage; }
    public void setAppointmentMessage(String appointmentMessage) { this.appointmentMessage = appointmentMessage; }

    public Integer getImportance() { return importance; }
    public void setImportance(Integer importance) { this.importance = importance; }

    public Integer getAgentID() {
        return agentID;
    }
}

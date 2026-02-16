package com.calendar.appointment_manager.DTO;

public class StatisticAgentDTO {
    private int id;
    private boolean inbound;
    private boolean diversionOnBusy;
    private boolean diversionOnNoAnswer;
    private boolean diversionOnAgentPaused;
    private boolean overflowNoMember;
    private boolean agentDisconnected;
    public StatisticAgentDTO(int id, boolean inbound, boolean diversionOnBusy){
        this.id = id;
        this.inbound=inbound;
        this.diversionOnBusy=diversionOnBusy;
    }

    public int getId() {
        return id;
    }

    public boolean isInbound() {
        return inbound;
    }

    public boolean isAgentDisconnected() {
        return agentDisconnected;
    }

    public void setAgentDisconnected(boolean agentDisconnected) {
        this.agentDisconnected = agentDisconnected;
    }
}

package com.calendar.appointment_manager.models;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "Statistic_OutboundGroup", schema = "dbo")
public class StatisticOutboundGroup {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "StatOutboundID")
    private Long statOutboundId;

    @Column(name = "AgentID")
    private Long agentId;

    @Column(name = "TaskID")
    private Long taskId;

    // optional fields if needed later
    @Column(name = "StartTime")
    private LocalDateTime startTime;

    // getters & setters
    public Long getStatOutboundId() {
        return statOutboundId;
    }

    public void setStatOutboundId(Long statOutboundId) {
        this.statOutboundId = statOutboundId;
    }

    public Long getAgentId() {
        return agentId;
    }

    public void setAgentId(Long agentId) {
        this.agentId = agentId;
    }

    public Long getTaskId() {
        return taskId;
    }

    public void setTaskId(Long taskId) {
        this.taskId = taskId;
    }
}

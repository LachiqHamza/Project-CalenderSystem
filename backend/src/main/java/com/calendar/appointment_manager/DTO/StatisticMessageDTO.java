package com.calendar.appointment_manager.DTO;

import jakarta.persistence.Column;

import java.time.LocalDateTime;

public class StatisticMessageDTO {
    public Integer id;
    public String text;
    private LocalDateTime time;
    private LocalDateTime timeUTC;
    private Integer senderId;
    private Boolean deletedBySender;

    public StatisticMessageDTO(String text, LocalDateTime time, LocalDateTime timeUTC, Integer senderId, Boolean deletedBySender) {
        this.text = text;
        this.time = time;
        this.timeUTC = timeUTC;
        this.senderId = senderId;
        this.deletedBySender = deletedBySender;
    }

    public Integer getId() {
        return id;
    }

    public String getText() {
        return text;
    }

    public LocalDateTime getTime() {
        return time;
    }

    public LocalDateTime getTimeUTC() {
        return timeUTC;
    }

    public Integer getSenderId() {
        return senderId;
    }

    public Boolean getDeletedBySender() {
        return deletedBySender;
    }
}

package com.calendar.appointment_manager.models;


import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
public class StatisticMessageModel {
    @Id
    @GeneratedValue(strategy= GenerationType.IDENTITY)
    @Column(name = "MessageId")
    private Integer id;
    @Column(name="MessageText")
    private String text;
    @Column(name="MessageTime")
    private LocalDateTime time;
    @Column(name="MessageTimeUTC")
    private LocalDateTime timeUTC;
    @Column(name="SenderId")
    private Integer senderId;
    @Column(name="DeletedBySender")
    private Boolean deletedBySender;

    public StatisticMessageModel(String text, LocalDateTime time, LocalDateTime timeUTC, Integer senderId, Boolean deletedBySender) {
        this.text = text;
        this.time = time;
        this.timeUTC = timeUTC;
        this.senderId = senderId;
        this.deletedBySender = deletedBySender;
    }

    public StatisticMessageModel() {
    }

    public Integer getId() {
        return id;
    }

    public String getText() {
        return text;
    }

    public void setText(String text) {
        this.text = text;
    }

    public LocalDateTime getTime() {
        return time;
    }

    public void setTime(LocalDateTime time) {
        this.time = time;
    }

    public LocalDateTime getTimeUTC() {
        return timeUTC;
    }

    public void setTimeUTC(LocalDateTime timeUTC) {
        this.timeUTC = timeUTC;
    }

    public Integer getSenderId() {
        return senderId;
    }

    public void setSenderId(Integer senderId) {
        this.senderId = senderId;
    }

    public Boolean getDeletedBySender() {
        return deletedBySender;
    }

    public void setDeletedBySender(Boolean deletedBySender) {
        this.deletedBySender = deletedBySender;
    }
}

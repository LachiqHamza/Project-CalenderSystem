package com.calendar.appointment_manager.services;

import com.calendar.appointment_manager.models.StatisticMessageModel;

import java.util.List;
public interface StatisticMessageService {

    List <StatisticMessageModel> findByDTOMessageId(Integer msgId);
    List <StatisticMessageModel> findByDTOSenderID(Integer senderId);
}

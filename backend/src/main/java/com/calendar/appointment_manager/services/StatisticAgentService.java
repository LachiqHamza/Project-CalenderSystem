package com.calendar.appointment_manager.services;

import com.calendar.appointment_manager.DTO.StatisticAgentDTO;
import org.springframework.stereotype.Service;
import org.springframework.data.domain.Page;

@Service
public interface StatisticAgentService {
    Page <StatisticAgentDTO> getAllAgents();
//    StatisticAg
}

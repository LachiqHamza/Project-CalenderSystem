package com.calendar.appointment_manager.services;

import java.util.List;

public interface StatisticOutboundGroupService {
    List<Long> getTaskIdsByAgentId(Long agentId);
}

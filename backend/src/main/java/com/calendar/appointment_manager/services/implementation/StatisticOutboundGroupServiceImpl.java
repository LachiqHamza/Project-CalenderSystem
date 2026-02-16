package com.calendar.appointment_manager.services.implementation;

import com.calendar.appointment_manager.repositories.StatisticOutboundGroupRepository;
import com.calendar.appointment_manager.services.StatisticOutboundGroupService;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class StatisticOutboundGroupServiceImpl
        implements StatisticOutboundGroupService {

    private final StatisticOutboundGroupRepository repository;

    public StatisticOutboundGroupServiceImpl(
            StatisticOutboundGroupRepository repository) {
        this.repository = repository;
    }

    @Override
    public List<Long> getTaskIdsByAgentId(Long agentId) {
        return repository.findDistinctTaskIdsByAgentId(agentId);
    }
}

package com.calendar.appointment_manager.repositories;

import com.calendar.appointment_manager.models.StatisticOutboundGroup;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface StatisticOutboundGroupRepository
        extends JpaRepository<StatisticOutboundGroup, Long> {

    @Query("""
       SELECT DISTINCT s.taskId
       FROM StatisticOutboundGroup s
       WHERE s.agentId = :agentId
       """)
    List<Long> findDistinctTaskIdsByAgentId(@Param("agentId") Long agentId);
}

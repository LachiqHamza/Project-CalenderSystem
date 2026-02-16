package com.calendar.appointment_manager.repositories;

import com.calendar.appointment_manager.models.StatisticMessageModel;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface StatisticMessageRepository extends JpaRepository<StatisticMessageModel,Integer> {
    Optional <StatisticMessageModel> findById(Integer id);
    List<StatisticMessageModel> findBySenderId(Integer senderId);
}

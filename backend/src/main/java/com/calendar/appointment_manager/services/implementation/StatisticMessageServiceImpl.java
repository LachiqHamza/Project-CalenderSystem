package com.calendar.appointment_manager.services.implementation;

import com.calendar.appointment_manager.DTO.StatisticMessageDTO;
import com.calendar.appointment_manager.models.StatisticMessageModel;
import com.calendar.appointment_manager.repositories.StatisticMessageRepository;
import com.calendar.appointment_manager.services.StatisticMessageService;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class StatisticMessageServiceImpl implements StatisticMessageService {

    private final StatisticMessageRepository statisticMessageRepository;

    public StatisticMessageServiceImpl(StatisticMessageRepository statisticMessageRepository) {
        this.statisticMessageRepository = statisticMessageRepository;
    }

    // -------------------- Entity methods --------------------

    @Override
    public List<StatisticMessageModel> findByDTOMessageId(Integer msgId) {
        return statisticMessageRepository.findById(msgId)
                .map(List::of) // Convert Optional to List
                .orElse(List.of());
    }

    @Override
    public List<StatisticMessageModel> findByDTOSenderID(Integer senderId) {
        return statisticMessageRepository.findBySenderId(senderId);
    }

    // -------------------- DTO methods --------------------
    public List<StatisticMessageDTO> findDTOByMessageId(Integer msgId) {
        return findByDTOMessageId(msgId)
                .stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    public List<StatisticMessageDTO> findDTOBySenderId(Integer senderId) {
        return findByDTOSenderID(senderId)
                .stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    // -------------------- Utility --------------------
    private StatisticMessageDTO convertToDTO(StatisticMessageModel msg) {
        return new StatisticMessageDTO(
                msg.getText(),
                msg.getTime(),
                msg.getTimeUTC(),
                msg.getSenderId(),
                msg.getDeletedBySender()
        );
    }
}

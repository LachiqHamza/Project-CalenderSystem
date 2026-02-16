package com.calendar.appointment_manager.Controllers;

import com.calendar.appointment_manager.models.StatisticMessageModel;
import com.calendar.appointment_manager.services.StatisticMessageService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/messages")
public class StatisticMessageController {
    private final StatisticMessageService statisticMessageService;

    public StatisticMessageController(StatisticMessageService statisticMessageService) {
        this.statisticMessageService = statisticMessageService;
    }

    @GetMapping("/bysender/{senderId}")
    public ResponseEntity<List<StatisticMessageModel>> getBySenderID(@PathVariable Integer senderId) {
        List<StatisticMessageModel> messages = statisticMessageService.findByDTOSenderID(senderId);

        if (messages.isEmpty()) {
            return ResponseEntity.noContent().build();
        }

        return ResponseEntity.ok(messages);
    }



}

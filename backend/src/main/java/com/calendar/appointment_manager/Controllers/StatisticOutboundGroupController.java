package com.calendar.appointment_manager.Controllers;

import com.calendar.appointment_manager.services.StatisticOutboundGroupService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/statistics/agent")
public class StatisticOutboundGroupController {

    private final StatisticOutboundGroupService service;

    public StatisticOutboundGroupController(
            StatisticOutboundGroupService service) {
        this.service = service;
    }

    @GetMapping("/{agentId}/tasks")
    public List<Long> getTaskIdsByAgentId(
            @PathVariable Long agentId) {
        return service.getTaskIdsByAgentId(agentId);
    }
}

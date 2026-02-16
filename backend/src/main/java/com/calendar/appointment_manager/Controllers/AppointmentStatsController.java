package com.calendar.appointment_manager.Controllers;

import com.calendar.appointment_manager.DTO.DailyCountDTO;
import com.calendar.appointment_manager.DTO.StatisticAppointmentDTO;
import com.calendar.appointment_manager.services.StatisticAppointmentService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/appointments")
public class AppointmentStatsController {

    private final StatisticAppointmentService service;

    public AppointmentStatsController(StatisticAppointmentService service) {
        this.service = service;
    }

    // --------------------------------------------------
    // HEALTH CHECK (MUST WORK)
    // --------------------------------------------------
    @GetMapping("/ping")
    public String ping() {
        return "appointments controller is working";
    }

    // --------------------------------------------------
    // SURVEY ONLY
    // --------------------------------------------------
    // GET /api/appointments/by-survey?surveyId=5
    @GetMapping("/by-survey")
    public List<StatisticAppointmentDTO> bySurvey(
            @RequestParam Long surveyId) {
        return service.findDTOBySurvey(surveyId);
    }

    // --------------------------------------------------
    // AGENT + SURVEY
    // --------------------------------------------------
    // GET /api/appointments/by-agent-survey?agentIds=12,15&surveyId=5
    @GetMapping("/by-agent-survey")
    public List<StatisticAppointmentDTO> byAgentAndSurvey(
            @RequestParam List<Integer> agentIds,
            @RequestParam Long surveyId
    ) {
        return service.findDTOByAgentsAndSurvey(agentIds, surveyId);
    }

    // --------------------------------------------------
    // DATE + SURVEY
    // --------------------------------------------------
    // GET /api/appointments/by-date?date=2025-01-15&surveyId=5
    @GetMapping("/by-date")
    public List<StatisticAppointmentDTO> byDateAndSurvey(
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate date,
            @RequestParam Long surveyId) {

        return service.findByDateAndSurvey(date, surveyId);
    }

    // --------------------------------------------------
    // AGENT + DATE RANGE + SURVEY
    // --------------------------------------------------
    // GET /api/appointments/by-agent-range?agentId=12&start=2025-01-01&end=2025-01-31&surveyId=5
    @GetMapping("/by-agent-range")
    public List<StatisticAppointmentDTO> byAgentDateRangeSurvey(
            @RequestParam Integer agentId,
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate start,
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate end,
            @RequestParam Long surveyId) {

        return service.findDTOByAgentAndDateRangeAndSurvey(
                agentId, start, end, surveyId);
    }

    // --------------------------------------------------
    // DAILY COUNTS (AGENT + SURVEY)
    // --------------------------------------------------
    // GET /api/appointments/daily-counts/agent?agentId=12&start=2025-01-01&end=2025-01-31&surveyId=5
    @GetMapping("/daily-counts/agent")
    public List<DailyCountDTO> dailyCountsAgent(
            @RequestParam Integer agentId,
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate start,
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate end,
            @RequestParam Long surveyId) {

        return service.getDailyCountsByAgentAndMonthSurvey(
                agentId, surveyId, start, end);
    }

    // --------------------------------------------------
    // DAILY COUNTS (MONTH + SURVEY)
    // --------------------------------------------------
    // GET /api/appointments/daily-counts/month?year=2025&month=1&surveyId=5
    @GetMapping("/daily-counts/month")
    public List<DailyCountDTO> dailyCountsMonth(
            @RequestParam int year,
            @RequestParam int month,
            @RequestParam Long surveyId) {

        return service.getDailyCountsForMonthSurvey(year, month, surveyId);
    }
}

package com.calendar.appointment_manager.Controllers;

import com.calendar.appointment_manager.DTO.DailyCountDTO;
import com.calendar.appointment_manager.DTO.StatisticAppointmentDTO;
import com.calendar.appointment_manager.models.AppointmentModel;
import com.calendar.appointment_manager.services.StatisticAppointmentService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.data.domain.Page;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/appointments")
public class StatisticAppointmentController {

    private final StatisticAppointmentService appointmentService;

    public StatisticAppointmentController(StatisticAppointmentService appointmentService) {
        this.appointmentService = appointmentService;
    }

    @GetMapping
    public Page<StatisticAppointmentDTO> getAppointments(@RequestParam(defaultValue = "0") int page) {
        return appointmentService.getAppointments(page);
    }
    // GET appointments by agent ID
    @GetMapping("/byagent/{agentID}")
    public ResponseEntity<List<StatisticAppointmentDTO>> getAppointmentsDTOByAgent(@PathVariable Integer agentID) {
        List<StatisticAppointmentDTO> appointments = appointmentService.findDTOByAgentID(agentID);
        if (appointments.isEmpty()) {
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.ok(appointments);
    }

    @GetMapping("/bydate")
    public ResponseEntity<List<StatisticAppointmentDTO>> getAppointmentsByDate(
            @RequestParam("date") String dateString) {

        LocalDate date = LocalDate.parse(dateString); // Expecting format: YYYY-MM-DD
        List<StatisticAppointmentDTO> appointments = appointmentService.findByDate(date);

        if (appointments.isEmpty()) {
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.ok(appointments);
    }

    @GetMapping("/byagent/{agentId}/bydate/{date}")
    public ResponseEntity<List<StatisticAppointmentDTO>> getAppointmentsByAgentAndDate(
            @PathVariable Integer agentId,
            @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    ) {
        List<StatisticAppointmentDTO> appointments = appointmentService.findDTOByAgentAndDate(agentId, date);
        if (appointments.isEmpty()) {
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.ok(appointments);
    }
    @GetMapping("/byagent/{agentId}/bymonth/{year}/{month}")
    public ResponseEntity<List<StatisticAppointmentDTO>> getAppointmentsByAgentAndMonth(
            @PathVariable Integer agentId,
            @PathVariable int year,
            @PathVariable int month
    ) {
        LocalDate startOfMonth = LocalDate.of(year, month, 1);
        LocalDate endOfMonth = startOfMonth.withDayOfMonth(startOfMonth.lengthOfMonth());

        List<StatisticAppointmentDTO> appointments =
                appointmentService.findDTOByAgentAndDateRange(agentId, startOfMonth, endOfMonth);

        if (appointments.isEmpty()) {
            return ResponseEntity.noContent().build();
        }

        return ResponseEntity.ok(appointments);
    }

    @GetMapping("/byagent/{agentId}/bymonth/{year}/{month}/dailycounts")
    public ResponseEntity<List<DailyCountDTO>> getDailyCountsByAgentAndMonth(
            @PathVariable Integer agentId,
            @PathVariable int year,
            @PathVariable int month
    ) {
        LocalDate start = LocalDate.of(year, month, 1);
        LocalDate end = start.withDayOfMonth(start.lengthOfMonth());

        List<DailyCountDTO> counts = appointmentService.getDailyCountsByAgentAndMonth(agentId, start, end);

        if (counts.isEmpty()) {
            return ResponseEntity.noContent().build();
        }

        return ResponseEntity.ok(counts);
    }
    // 1️⃣ Get all appointments for a specific month
    @GetMapping("/month/{year}/{month}")
    public ResponseEntity<List<StatisticAppointmentDTO>> getAppointmentsForMonth(
            @PathVariable int year,
            @PathVariable int month
    ) {
        List<StatisticAppointmentDTO> appointments = appointmentService.findDTOByMonth(year, month);

        if (appointments.isEmpty()) {
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.ok(appointments);
    }

    // 2️⃣ Get daily counts of appointments for a specific month
    @GetMapping("/month/{year}/{month}/daily-count")
    public ResponseEntity<List<DailyCountDTO>> getDailyCountsForMonth(
            @PathVariable int year,
            @PathVariable int month
    ) {
        List<DailyCountDTO> counts = appointmentService.getDailyCountsForMonth(year, month);

        if (counts.isEmpty()) {
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.ok(counts);
    }


}

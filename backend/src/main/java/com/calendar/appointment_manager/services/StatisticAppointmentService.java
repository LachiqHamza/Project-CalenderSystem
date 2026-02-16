package com.calendar.appointment_manager.services;

import com.calendar.appointment_manager.DTO.DailyCountDTO;
import com.calendar.appointment_manager.DTO.StatisticAppointmentDTO;
import com.calendar.appointment_manager.models.AppointmentModel;
import org.springframework.data.domain.Page;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface StatisticAppointmentService {

    // -------------------------
    // READ ONLY
    // -------------------------
    Optional<AppointmentModel> getAppointmentById(Integer id);

    // -------------------------
// AGENT(S) + SURVEY
// -------------------------
    List<StatisticAppointmentDTO> findDTOByAgentsAndSurvey(
            List<Integer> agentIds,
            Long surveyId
    );

    // -------------------------
    // DATE + SURVEY
    // -------------------------
    List<StatisticAppointmentDTO> findByDateAndSurvey(
            LocalDate date,
            Long surveyId
    );

    // -------------------------
    // AGENT + DATE RANGE + SURVEY
    // -------------------------
    List<StatisticAppointmentDTO> findDTOByAgentAndDateRangeAndSurvey(
            Integer agentID,
            LocalDate start,
            LocalDate end,
            Long surveyId
    );

    // -------------------------
    // DAILY COUNTS FOR AGENT + SURVEY
    // -------------------------
    List<DailyCountDTO> getDailyCountsByAgentAndMonthSurvey(
            Integer agentID,
            Long surveyId,
            LocalDate start,
            LocalDate end
    );

    // -------------------------
    // MONTH + SURVEY
    // -------------------------
    List<StatisticAppointmentDTO> findDTOByMonthAndSurvey(
            int year,
            int month,
            Long surveyId
    );

    // -------------------------
    // DAILY COUNTS MONTH + SURVEY
    // -------------------------
    List<DailyCountDTO> getDailyCountsForMonthSurvey(
            int year,
            int month,
            Long surveyId
    );

    // -------------------------
    // SURVEY ONLY
    // -------------------------
    List<StatisticAppointmentDTO> findDTOBySurvey(Long surveyId);
}

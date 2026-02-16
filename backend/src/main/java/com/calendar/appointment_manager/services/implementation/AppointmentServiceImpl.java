package com.calendar.appointment_manager.services.implementation;

import com.calendar.appointment_manager.DTO.DailyCountDTO;
import com.calendar.appointment_manager.DTO.StatisticAppointmentDTO;
import com.calendar.appointment_manager.models.AppointmentModel;
import com.calendar.appointment_manager.repositories.AppointmentRepository;
import com.calendar.appointment_manager.services.StatisticAppointmentService;
import com.calendar.appointment_manager.services.externalsCalls.ExternalListsService;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class AppointmentServiceImpl implements StatisticAppointmentService {

    private final AppointmentRepository appointmentRepository;
    private final ExternalListsService externalListsService;

    public AppointmentServiceImpl(
            AppointmentRepository appointmentRepository,
            ExternalListsService externalListsService
    ) {
        this.appointmentRepository = appointmentRepository;
        this.externalListsService = externalListsService;
    }

    // -------------------------
    // SAFE DTO MAPPER (NO DID)
    // -------------------------
    private StatisticAppointmentDTO mapToDTO(AppointmentModel appt) {
        return new StatisticAppointmentDTO(
                appt.getId(),
                appt.getListID(),
                appt.getCallID(),
                appt.getAppointmentTimeUTC(),
                appt.getAppointmentMessage(),
                appt.getImportance(),
                appt.getAgentID()
        );
    }

    private List<Integer> surveyToListIds(Long surveyId) {
        return externalListsService.getListIdsBySurveyId(surveyId)
                .stream()
                .map(Long::intValue)
                .toList();
    }

    @Override
    public Optional<AppointmentModel> getAppointmentById(Integer id) {
        return appointmentRepository.findById(id);
    }

    @Override
    public List<StatisticAppointmentDTO> findDTOByAgentsAndSurvey(
            List<Integer> agentIds,
            Long surveyId
    ) {
        List<Integer> listIds = surveyToListIds(surveyId);

        return appointmentRepository
                .findByAgentIDsAndListIDsWithDid(agentIds, listIds)
                .stream()
                .map(this::mapToDTO)
                .toList();
    }

    @Override
    public List<StatisticAppointmentDTO> findByDateAndSurvey(LocalDate date, Long surveyId) {
        LocalDateTime start = date.atStartOfDay();
        LocalDateTime end = date.atTime(23, 59, 59);
        List<Integer> listIds = surveyToListIds(surveyId);

        return appointmentRepository
                .findByAppointmentTimeUTCBetweenAndListIDsWithDid(start, end, listIds)
                .stream()
                .map(this::mapToDTO)
                .toList();
    }

    @Override
    public List<StatisticAppointmentDTO> findDTOByAgentAndDateRangeAndSurvey(Integer agentId, LocalDate startDate, LocalDate endDate, Long surveyId) {
        LocalDateTime start = startDate.atStartOfDay();
        LocalDateTime end = endDate.atTime(23, 59, 59);
        List<Integer> listIds = surveyToListIds(surveyId);

        return appointmentRepository
                .findByAgentIDAndAppointmentTimeUTCBetweenAndListIDsWithDid(agentId, start, end, listIds)
                .stream()
                .map(this::mapToDTO)
                .toList();
    }

    @Override
    public List<StatisticAppointmentDTO> findDTOByMonthAndSurvey(int year, int month, Long surveyId) {
        LocalDate startD = LocalDate.of(year, month, 1);
        LocalDate endD = startD.withDayOfMonth(startD.lengthOfMonth());
        List<Integer> listIds = surveyToListIds(surveyId);

        return appointmentRepository
                .findByAppointmentTimeUTCBetweenAndListIDsWithDid(startD.atStartOfDay(), endD.atTime(23, 59, 59), listIds)
                .stream()
                .map(this::mapToDTO)
                .toList();
    }

    @Override
    public List<StatisticAppointmentDTO> findDTOBySurvey(Long surveyId) {
        List<Integer> listIds = surveyToListIds(surveyId);

        return appointmentRepository
                .findByListIDsWithDid(listIds)
                .stream()
                .map(this::mapToDTO)
                .toList();
    }

    @Override
    public List<DailyCountDTO> getDailyCountsByAgentAndMonthSurvey(Integer agentId, Long surveyId, LocalDate start, LocalDate end) {
        LocalDateTime s = start.atStartOfDay();
        LocalDateTime e = end.atTime(23, 59, 59);
        List<Integer> listIds = surveyToListIds(surveyId);

        return appointmentRepository
                .countAppointmentsByDayNative(agentId, listIds, s, e)
                .stream()
                .map(r -> new DailyCountDTO(((java.sql.Date) r[0]).toLocalDate(), ((Number) r[1]).longValue()))
                .toList();
    }

    @Override
    public List<DailyCountDTO> getDailyCountsForMonthSurvey(int year, int month, Long surveyId) {
        LocalDate startD = LocalDate.of(year, month, 1);
        LocalDate endD = startD.withDayOfMonth(startD.lengthOfMonth());
        List<Integer> listIds = surveyToListIds(surveyId);

        return appointmentRepository
                .countAppointmentsByDayForMonth(startD.atStartOfDay(), endD.atTime(23, 59, 59), listIds)
                .stream()
                .map(r -> new DailyCountDTO(((java.sql.Date) r[0]).toLocalDate(), ((Number) r[1]).longValue()))
                .toList();
    }
}

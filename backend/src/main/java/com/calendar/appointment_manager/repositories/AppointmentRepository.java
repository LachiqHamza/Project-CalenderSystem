package com.calendar.appointment_manager.repositories;

import com.calendar.appointment_manager.models.AppointmentModel;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface AppointmentRepository extends JpaRepository<AppointmentModel, Integer> {

    // -------------------------
// AGENT IDS + LIST IDS WITH DID
// -------------------------
    @Query("""
        SELECT a FROM AppointmentModel a
        LEFT JOIN FETCH a.statisticCall c
        WHERE a.agentID IN :agentIds
        AND a.listID IN :listIds
        """)
    List<AppointmentModel> findByAgentIDsAndListIDsWithDid(
            @Param("agentIds") List<Integer> agentIds,
            @Param("listIds") List<Integer> listIds
    );

    // -------------------------
    // DATE RANGE + LIST IDS WITH DID
    // -------------------------
    @Query("""
            SELECT a FROM AppointmentModel a
            LEFT JOIN FETCH a.statisticCall c
            WHERE a.appointmentTimeUTC BETWEEN :start AND :end
            AND a.listID IN :listIds
            """)
    List<AppointmentModel> findByAppointmentTimeUTCBetweenAndListIDsWithDid(
            @Param("start") LocalDateTime start,
            @Param("end") LocalDateTime end,
            @Param("listIds") List<Integer> listIds
    );

    // -------------------------
    // AGENT + DATE RANGE + LIST IDS WITH DID
    // -------------------------
    @Query("""
            SELECT a FROM AppointmentModel a
            LEFT JOIN FETCH a.statisticCall c
            WHERE a.agentID = :agentId
            AND a.appointmentTimeUTC BETWEEN :start AND :end
            AND a.listID IN :listIds
            """)
    List<AppointmentModel> findByAgentIDAndAppointmentTimeUTCBetweenAndListIDsWithDid(
            @Param("agentId") Integer agentId,
            @Param("start") LocalDateTime start,
            @Param("end") LocalDateTime end,
            @Param("listIds") List<Integer> listIds
    );

    // -------------------------
    // DAILY COUNTS AGENT + SURVEY (native)
    // -------------------------
    @Query(value = """
            SELECT CAST(AppointmentTimeUTC AS DATE) AS day, COUNT(*) AS total
            FROM [dbo].[Statistic_Appointment]
            WHERE AgentID = :agentId AND ListID IN (:listIds)
            AND AppointmentTimeUTC BETWEEN :start AND :end
            GROUP BY CAST(AppointmentTimeUTC AS DATE)
            ORDER BY day
            """, nativeQuery = true)
    List<Object[]> countAppointmentsByDayNative(
            @Param("agentId") Integer agentId,
            @Param("listIds") List<Integer> listIds,
            @Param("start") LocalDateTime start,
            @Param("end") LocalDateTime end
    );

    // -------------------------
    // DAILY COUNTS MONTH + SURVEY (native)
    // -------------------------
    @Query(value = """
            SELECT CAST(AppointmentTimeUTC AS DATE) AS day, COUNT(*) AS total
            FROM [dbo].[Statistic_Appointment]
            WHERE ListID IN (:listIds)
            AND AppointmentTimeUTC BETWEEN :start AND :end
            GROUP BY CAST(AppointmentTimeUTC AS DATE)
            ORDER BY day
            """, nativeQuery = true)
    List<Object[]> countAppointmentsByDayForMonth(
            @Param("start") LocalDateTime start,
            @Param("end") LocalDateTime end,
            @Param("listIds") List<Integer> listIds
    );

    // -------------------------
    // SURVEY ONLY WITH DID
    // -------------------------
    @Query("""
            SELECT a FROM AppointmentModel a
            LEFT JOIN FETCH a.statisticCall c
            WHERE a.listID IN :listIds
            """)
    List<AppointmentModel> findByListIDsWithDid(
            @Param("listIds") List<Integer> listIds
    );
}

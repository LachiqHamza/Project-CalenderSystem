package com.calendar.appointment_manager.DTO;

import java.time.LocalDate;

public class DailyCountDTO {
    private LocalDate date;
    private Long count;

    public DailyCountDTO(LocalDate date, Long count) {
        this.date = date;
        this.count = count;
    }

    public LocalDate getDate() { return date; }
    public Long getCount() { return count; }
}
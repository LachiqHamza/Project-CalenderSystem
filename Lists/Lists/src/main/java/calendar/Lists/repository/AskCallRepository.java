package calendar.Lists.repository;

import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class AskCallRepository {

    private final JdbcTemplate jdbcTemplate;

    public AskCallRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public String findAskTelephone(Integer listId, Long callId) {

        if (listId == null || listId <= 0) {
            throw new IllegalArgumentException("Invalid listId");
        }

        String tableName = "AskCall" + listId;

        String sql = """
            SELECT TOP 1 AskTelephone
            FROM dbo.%s
            WHERE CallID = ?
        """.formatted(tableName);

        try {
            return jdbcTemplate.queryForObject(sql, String.class, callId);
        } catch (EmptyResultDataAccessException e) {
            return null;
        }
    }
}

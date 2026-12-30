package shop.orders.api;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.SQLException;
import java.util.Map;

@RestController
public class HealthController {

    private final DataSource dataSource;

    public HealthController(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    /** Really asks MySQL, rather than only reporting that this program runs. */
    @GetMapping("/health")
    public ResponseEntity<Map<String, String>> health() {
        boolean up = isDatabaseUp();
        return ResponseEntity.status(up ? 200 : 503).body(Map.of(
                "status", up ? "ok" : "down",
                "service", "orders",
                "database", up ? "up" : "down"));
    }

    private boolean isDatabaseUp() {
        try (Connection connection = dataSource.getConnection()) {
            return connection.isValid(1);
        } catch (SQLException e) {
            return false;
        }
    }
}

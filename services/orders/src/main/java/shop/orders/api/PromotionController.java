package shop.orders.api;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import shop.orders.api.dto.PromotionDtos.PromotionRequest;
import shop.orders.api.dto.PromotionDtos.PromotionResponse;
import shop.orders.service.PromotionService;

import java.util.List;

@RestController
@RequestMapping("/api/orders/promotions")
public class PromotionController {

    private final PromotionService promotions;

    public PromotionController(PromotionService promotions) {
        this.promotions = promotions;
    }

    @GetMapping
    public List<PromotionResponse> list() {
        return promotions.list().stream().map(PromotionResponse::of).toList();
    }

    @PostMapping
    public PromotionResponse save(@RequestBody @Valid PromotionRequest request) {
        return PromotionResponse.of(promotions.save(request));
    }

    @PatchMapping("/{code}")
    public PromotionResponse change(@PathVariable String code, @RequestBody @Valid PromotionRequest request) {
        return PromotionResponse.of(promotions.change(code, request));
    }

    @PatchMapping("/{code}/toggle")
    public PromotionResponse toggle(@PathVariable String code) {
        return PromotionResponse.of(promotions.toggle(code));
    }

    @DeleteMapping("/{code}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String code) {
        promotions.delete(code);
    }
}

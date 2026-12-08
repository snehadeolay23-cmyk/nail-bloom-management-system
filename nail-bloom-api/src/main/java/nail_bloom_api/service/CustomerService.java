package nail_bloom_api.service;

import java.util.List;
import java.util.Locale;
import java.util.UUID;
import nail_bloom_api.dto.ApiDtos.CustomerRequest;
import nail_bloom_api.dto.ApiDtos.CustomerResponse;
import nail_bloom_api.exception.ConflictException;
import nail_bloom_api.exception.NotFoundException;
import nail_bloom_api.model.Customer;
import nail_bloom_api.repository.CustomerRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class CustomerService {
    private final CustomerRepository customers;

    public CustomerService(CustomerRepository customers) {
        this.customers = customers;
    }

    public CustomerResponse create(CustomerRequest request) {
        String email = normalizeEmail(request.email());
        if (customers.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("A customer with this email already exists");
        }
        return toResponse(customers.save(new Customer(request.fullName().trim(), email, request.phone().trim())));
    }

    @Transactional(readOnly = true)
    public List<CustomerResponse> findAll() {
        return customers.findAll().stream().map(CustomerService::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public CustomerResponse findById(UUID id) {
        return toResponse(getCustomer(id));
    }

    public CustomerResponse update(UUID id, CustomerRequest request) {
        Customer customer = getCustomer(id);
        String email = normalizeEmail(request.email());
        if (customers.existsByEmailIgnoreCaseAndIdNot(email, id)) {
            throw new ConflictException("A customer with this email already exists");
        }
        customer.setFullName(request.fullName().trim());
        customer.setEmail(email);
        customer.setPhone(request.phone().trim());
        return toResponse(save(customer));
    }

    public void delete(UUID id) {
        customers.delete(getCustomer(id));
    }

    private Customer save(Customer customer) {
        try {
            return customers.save(customer);
        } catch (DataIntegrityViolationException exception) {
            throw new ConflictException("Customer cannot be saved because its email is already in use");
        }
    }

    private Customer getCustomer(UUID id) {
        return customers.findById(id).orElseThrow(() -> new NotFoundException("Customer not found: " + id));
    }

    private static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private static CustomerResponse toResponse(Customer customer) {
        return new CustomerResponse(customer.getId(), customer.getFullName(), customer.getEmail(), customer.getPhone());
    }
}

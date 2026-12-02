package com.example.api_gateway;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = {
		"security.jwt.secret=test-secret-which-is-at-least-thirty-two-characters",
		"security.users.admin.username=admin",
		"security.users.admin.password=test-admin-password",
		"security.users.user.username=user",
		"security.users.user.password=test-user-password"
})
class ApiGatewayApplicationTests {

	@Test
	void contextLoads() {
	}

}

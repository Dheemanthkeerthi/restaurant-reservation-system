package com.example.restaurant.exception;

import org.springframework.http.HttpStatus;

/** Business-rule or lookup failure that is translated to a JSON error response. */
public class ApiException extends RuntimeException {
    private final HttpStatus status;

    public ApiException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    public HttpStatus getStatus() {
        return status;
    }
}

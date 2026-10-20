import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LoginForm } from "@/app/login/login-form";

const push = vi.fn();
const refresh = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: push, refresh })
}));

const loginMock = vi.fn();
vi.mock("@/lib/api/endpoints", () => ({
  auth: {
    login: (...args: unknown[]) => loginMock(...args)
  }
}));

describe("LoginForm", () => {
  beforeEach(() => {
    push.mockReset();
    refresh.mockReset();
    loginMock.mockReset();
  });

  it("shows a validation error for an invalid email", async () => {
    render(<LoginForm />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/email/i), "not-an-email");
    await user.type(screen.getByLabelText(/password/i), "x");
    await user.click(screen.getByRole("button", { name: /sign in/i }));
    await waitFor(() => {
      expect(screen.getByText(/valid email/i)).toBeInTheDocument();
    });
    expect(loginMock).not.toHaveBeenCalled();
  });

  it("submits and navigates on success", async () => {
    loginMock.mockResolvedValueOnce({ id: "u-1" });
    render(<LoginForm />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/email/i), "a@example.com");
    await user.type(screen.getByLabelText(/password/i), "password");
    await user.click(screen.getByRole("button", { name: /sign in/i }));
    await waitFor(() => expect(loginMock).toHaveBeenCalledWith("a@example.com", "password"));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/overview"));
  });

  it("shows a server error message", async () => {
    const { ApiRequestError } = await import("@/lib/api/client");
    loginMock.mockRejectedValueOnce(
      new ApiRequestError(401, {
        code: "unauthorized",
        message: "Invalid credentials",
        request_id: "req-1"
      })
    );
    render(<LoginForm />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/email/i), "a@example.com");
    await user.type(screen.getByLabelText(/password/i), "wrong");
    await user.click(screen.getByRole("button", { name: /sign in/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/invalid credentials/i);
    expect(push).not.toHaveBeenCalled();
  });
});
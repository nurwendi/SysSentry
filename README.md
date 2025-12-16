# SysSentry

![SysSentry Logo](/logo.png)

**SysSentry** is a modern, lightweight Linux server monitoring dashboard. It acts as your system's silent guardian, providing realtime insights into performance, security, and user activity with a sleek, OLED-friendly "Pitch Black" interface.

**Repository**: [https://github.com/nurwendi/SysSentry](https://github.com/nurwendi/SysSentry)

## Features

-   **Real-time Monitoring**: Live gauges for CPU Load, Memory Usage, and Disk Storage.
-   **Process Management**: View top resource-consuming processes.
-   **Network Security**:
    -   Active Port Monitoring: See which ports are listening and what protocols they use.
-   **User Activity (New)**:
    -   **Active Sessions**: Monitor currently logged-in users (SSH, TTY).
    -   **Login History**: Audit recent system logins with IP source tracking.
-   **Secure Authentication**:
    -   Integrates with Linux PAM (System Users) for authentication.
    -   Secure HttpOnly cookies.
-   **Pitch Black Theme**: A true black (`#000000`) UI designed for high contrast and OLED displays.

## Installation Guide

This guide assumes you are installing SysSentry on a Linux server (Ubuntu/Debian/CentOS) at the location `/opt/SysSentry`.

### Prerequisites

-   **Node.js** (v18 or later)
-   **Build Tools** (for compiling PAM authentication module):
    -   Ubuntu/Debian: `sudo apt install build-essential python3`
    -   CentOS/RHEL: `sudo yum groupinstall "Development Tools"`

### Step 1: Clone the Repository

Navigate to the `/opt` directory and clone the project.

```bash
cd /opt
sudo git clone https://github.com/nurwendi/SysSentry.git
sudo chown -R $USER:$USER /opt/SysSentry
cd SysSentry
```

### Step 2: Install Dependencies

Install the necessary Node.js packages. This will also compile the `node-linux-pam` native module.

```bash
npm install
```

> **Note**: If you encounter errors related to `node-linux-pam`, ensure you have the `libpam0g-dev` package installed (`sudo apt install libpam0g-dev`).

### Step 3: Build the Application

Build the Next.js application for production.

```bash
npm run build
```

### Step 4: Running the Server

You can run the server directly using:

```bash
npm run start
```

The application will be available at `http://your-server-ip:750`.

### Step 5: Setup as a Systemd Service (Recommended)

To keep SysSentry running in the background and start automatically on boot, create a systemd service file.

1.  Create the service file:

```bash
sudo nano /etc/systemd/system/syssentry.service
```

2.  Paste the following configuration (adjust `User` and `ExecStart` path if necessary):

```ini
[Unit]
Description=SysSentry Monitoring Dashboard
After=network.target

[Service]
# Run as root to access privileged system info (optional, but recommended for full stats)
# OR run as a specific user if configured with necessary permissions.
User=root
WorkingDirectory=/opt/SysSentry
ExecStart=/usr/bin/npm run start
Restart=always

[Install]
WantedBy=multi-user.target
```

> **Tip**: Verify the path to `npm` using `which npm`. It might be `/usr/local/bin/npm` depending on your installation.

3.  Enable and Start the service:

```bash
sudo systemctl daemon-reload
sudo systemctl enable syssentry
sudo systemctl start syssentry
```

4.  Check status:

```bash
sudo systemctl status syssentry
```

## Development

To run the project locally (Windows/Linux):

1.  Install dependencies: `npm install`
2.  Run dev server: `npm run dev`
3.  Open `http://localhost:750`

Authentication is mocked in Windows development environments for easier testing.

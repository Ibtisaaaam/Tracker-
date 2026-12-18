@echo off
echo Starting Decentralized Voting System...
echo.

:: Start Ganache in a new window
start "Ganache" cmd /k "echo Starting Ganache... && ganache --port 8545 --networkId 1337"

:: Wait 8 seconds for Ganache to fully start
timeout /t 8 /nobreak >nul

:: Run Truffle migration (in current window, so you can see success/failure)
echo.
echo Running Truffle Migration...
call truffle migrate --network ganache --reset
if %errorlevel% neq 0 (
    echo ❌ Migration failed!
    pause
    exit /b 1
)

:: Update config.json with new contract address
echo Updating config.json...
call node scripts/updateConfig.js

:: Copy Voting.json to src/contracts
echo Copying artifacts...
copy "build\contracts\Voting.json" "src\contracts\Voting.json" >nul

:: Start Backend server in new window
start "Backend" cmd /k "echo Starting Backend (server.js)... && node server.js"

:: Wait 3 seconds for backend to initialize
timeout /t 3 /nobreak >nul

:: Start Frontend in new window
start "Frontend" cmd /k "echo Starting Frontend (React)... && npm start"

echo.
echo ✅ All services started successfully!
echo - Ganache: http://127.0.0.1:8545
echo - Backend: http://localhost:5001
echo - Frontend: http://localhost:3000
echo.
pause

Available Accounts
==================
(0) 0x41A280D54c6e35d978cba0C3010Ff6b4fbca3b1e (1000 ETH)
(1) 0x54b53e814a4d02012F493Bd57205E8B8176D3e13 (1000 ETH)
(2) 0xa01C63c424d5F59FaA1208CD6250d5DAf9D40A60 (1000 ETH)
(3) 0x3426af976a0CeB36001d01DE59424B398B556323 (1000 ETH)
(4) 0x39B43a6780efE80fE1CF6519D63Fb0bAf3f77f96 (1000 ETH)
(5) 0xC8FF873720e976b4Cc3E42C9E4707D41Aa512f68 (1000 ETH)
(6) 0xF156ce08a24D727eabd183D053E9B275535853F7 (1000 ETH)
(7) 0x28d9210D22910448Ac9d9E713EF63AfCEdAd0Fd0 (1000 ETH)
(8) 0xA36e71533456da3ef6813F2c2ab3bf0aC5D5d0ED (1000 ETH)
(9) 0x5f62094dd3efd6E2E976532e1Be76C8f24c2E011 (1000 ETH)

Private Keys
==================
(0) 0x321cc348d41525e025fc6d02757a6ea13c360877d48e76106b77036a17064bd9
(1) 0xb82ed7954bcde21552cc08f547502bc067640cb52274b711a2ba117de4d5feef
(2) 0xb59dd687f6d2d9629e5fbb8897690b3c2568b70254c6e621257ba01684f93cdf
(3) 0xb83efef75133a22a4468208104cd6589db1ea4761fb58f76f3c9d3fbe291bb95
(4) 0x8bb028342430cb13136b11cb3f9fe0789738de3fa260697cbd9c9d3dd7b8fb17
(5) 0xab7979ea75cdef62b72002f616ee4452140e19fb226d178692854b9721991eef
(6) 0x7062b2bcd392e6703e530936f4b3f5e3b5c75d91d93948c383f181bb0b4ea659
(7) 0xecacb5e56046d31f3eab0e4e4267b4554bf80c37b7e3b382c67bfab244781392
(8) 0x570dd8e0fcac8b783ce0f8f1207e6870d4ee66407476efccb848b4455d756e66
(9) 0x6664aaf422f32f9f1f69f169e533db36ef255cb3295e215d456d4e3f427c66f2
@echo off
REM Empties the organisation data and loads the default master data.
cd /d "%~dp0backend"
echo.
echo This DELETES all company info, fiscal years, locations, business units,
echo divisions, departments, job families, job profiles and skills.
echo Employees, positions, jobs, grades, cost centers, branches and org trees
echo depend on them and are DELETED too. Login accounts are kept.
echo A backup of the database is saved first.
echo.
set "ANSWER="
set /p "ANSWER=Type YES to continue: "
if /i not "%ANSWER%"=="YES" (
    echo Cancelled. Nothing was changed.
    pause
    exit /b 0
)
call npx ts-node prisma/reset-master-data.ts
if errorlevel 1 (
    pause
    exit /b 1
)
echo.
echo Done. Sign out and sign in again in the browser to see the new data.
pause

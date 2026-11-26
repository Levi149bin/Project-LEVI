import subprocess, os, sys, time, webbrowser

os.chdir(os.path.dirname(os.path.abspath(__file__)))

# start brain.py as a separate hidden process
proc = subprocess.Popen(
    [r".venv\Scripts\pythonw.exe", "brain.py"],
    stdout=open("levi_log.txt", "w"),
    stderr=subprocess.STDOUT,
)

time.sleep(4)  # give Eel time to boot the server
webbrowser.open("http://localhost:8000")
"""在 Windows 启动窗口中检查本地课堂服务。只有服务就绪后才打开浏览器。"""
import json
import os
from pathlib import Path
import socket
import sys
import threading
import time
from urllib.request import build_opener, ProxyHandler
from urllib.error import URLError
import webbrowser

ROOT = Path(__file__).resolve().parents[1]
HOST = os.environ.get("FLOWLAB_HOST") or "127.0.0.1"
PORT = int(os.environ.get("FLOWLAB_PORT") or 8731)
LOCAL = "127.0.0.1" if HOST in ("0.0.0.0","localhost") else HOST
URL = f"http://{LOCAL}:{PORT}/"
OPENER = build_opener(ProxyHandler({}))
STORE = Path(os.environ.get("FLOWLAB_DATA") or ROOT / "classroom-data")

def ready():
    try:
        with OPENER.open(URL + "api/me", timeout=1.5) as resp:
            info = json.loads(resp.read(8192))
        if not isinstance(info,dict) or info.get("role") != "guest" or "ai" not in info:
            return False
        with OPENER.open(URL,timeout=2) as resp:
            return b"FlowLab" in resp.read(4096)
    except (URLError, OSError, ValueError):
        return False

def show_page(reuse=False):
    print("\n[已就绪] " + ("已连接正在运行的课堂。" if reuse else "课堂服务已启动。"))
    print("浏览器地址  " + URL)
    if HOST in ("127.0.0.1","localhost"):
        print("当前仅供本机练习和师生演示。")
    print("点击网页右上角「进入课堂」，选择学生或教师。")
    print("教师管理码和学生邀请码保存在 " + str(STORE / "access.txt"))
    if reuse:
        print("不用重复启动。正在使用原先的服务。")
    else:
        print("上课期间请保留本窗口。按 Ctrl+C 停止服务。")
    if os.environ.get("FLOWLAB_OPEN", "1") != "0":
        try:
            webbrowser.open(URL)
        except Exception:
            print("未能自动打开浏览器，请手动访问上方地址。")

def wait_ready():
    for _ in range(150):
        if ready():
            show_page()
            return
        time.sleep(.2)
    print("等待超时，请检查上方日志。浏览器地址为 " + URL)

def launch():
    if not (ROOT / "dist/index.html").is_file():
        print("没有找到实验网页，请解压整个课堂包后再运行。")
        return 1
    if ready():
        show_page(True)
        time.sleep(2)
        return 0
    try:
        with socket.create_connection((LOCAL,PORT), timeout=1):
            print(f"端口 {PORT} 已被占用，未识别出 FlowLab 课堂。请在系统中检查端口，或通过 FLOWLAB_PORT 指定其他端口。")
            return 1
    except OSError:
        pass
    print("[3/3] 正在启动课堂，请稍候…")
    import uvicorn
    from main import app
    threading.Thread(target=wait_ready,daemon=True).start()
    uvicorn.run(app,host=HOST,port=PORT,log_level="warning",access_log=False)
    return 0

if __name__=="__main__":
    try:
        sys.exit(launch())
    except KeyboardInterrupt:
        pass

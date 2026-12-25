FROM python:3.12-slim
WORKDIR /srv/flowlab
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt && useradd --create-home flowlab && mkdir /data && chown flowlab:flowlab /data
COPY server/main.py server/model_config.py server/
COPY dist/index.html dist/index.html
ENV FLOWLAB_DATA=/data FLOWLAB_OPEN=0 FLOWLAB_HOST=0.0.0.0
USER flowlab
VOLUME /data
EXPOSE 8731
CMD ["python", "-u", "server/main.py"]

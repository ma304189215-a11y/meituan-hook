FROM ubuntu:22.04

RUN apt-get update && apt-get install -y \
    build-essential \
    linux-headers-generic \
    bc \
    flex \
    bison \
    libssl-dev \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /src

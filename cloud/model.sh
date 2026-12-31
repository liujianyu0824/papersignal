set -euo pipefail
cd "$RUNNER_TEMP"
fetch() {
  curl -fsSL --retry 4 --retry-all-errors --max-time 480 -o "$1" "$2"
  echo "$3  $1" | sha256sum --check
}
fetch llama.tar.gz https://github.com/ggml-org/llama.cpp/releases/download/b8200/llama-b8200-bin-ubuntu-x64.tar.gz fcf928f21aa06f209586a32478354549f7670e917cc882520d5f7806b8ec5be3
tar xzf llama.tar.gz
model=Qwen3-4B-Instruct-2507
fetch model.gguf "https://huggingface.co/unsloth/$model-GGUF/resolve/a06e946bb6b655725eafa393f4a9745d460374c9/$model-Q4_K_M.gguf" 3605803b982cb64aead44f6c1b2ae36e3acdb41d8e46c8a94c6533bc4c67e597
export LD_LIBRARY_PATH="$PWD/llama-b8200"
llama-b8200/llama-server -m model.gguf --host 127.0.0.1 --port 8088 -c 16384 -np 1 -t "$(nproc)" > model.log 2>&1 &
for attempt in {1..90}; do
  if curl -sf http://127.0.0.1:8088/health; then exit 0; fi
  sleep 2
done
tail -30 model.log
exit 1

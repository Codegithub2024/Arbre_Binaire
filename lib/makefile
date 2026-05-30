CC      = gcc
CFLAGS  = -Wall -Wextra -O2 -fPIC
CORE    = ../core
SRCS    = $(CORE)/arbre.c $(CORE)/operations.c

# Linux/WSL → .so
all: arbre.so

arbre.so: $(SRCS)
	$(CC) $(CFLAGS) -shared -o $@ $^

# Windows (MSYS2/MinGW) → .dll
dll: $(SRCS)
	$(CC) $(CFLAGS) -shared -o arbre.dll $^

clean:
	rm -f arbre.so arbre.dll

.PHONY: all lib server clean

all: lib server

lib:
	$(MAKE) -C lib

server:
	$(MAKE) -C server

clean:
	$(MAKE) -C lib clean
	$(MAKE) -C server clean

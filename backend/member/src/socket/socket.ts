import { Socket as SocketType } from "socket.io";

export class Socket {
  public socket: SocketType | null = null;

  addSocket(socket: SocketType) {
    this.socket = socket;
  }
  removeSocket() {
    this.socket = null;
  }
}

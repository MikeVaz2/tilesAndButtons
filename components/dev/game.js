import {CardElement, h} from "../index.js";
export class SquareElement extends CardElement {
    constructor()  {
        super();
      
    }

    firstUpdated() {
        this.dataset.grow = 1;
        this.dataset.power = 1;
        this.dataset.top = 1;
        this.dataset.bottom = 1;
        this.dataset.right = 1;
        this.dataset.left = 1;
        this.dataset.attack = 1;
        this.dataset.defense = 1;
    }

    attack({target: _target, power: _power}) {
    }

    tick() {
        const squares = this.findSquares();
        console.log({squares});     
    }

}


export class GameElement extends CardElement {

    static styles = `
        :host {
            display: grid;
        }
        `;
    constructor() {
        super();
      
        this.players = [];
        this.squares = [];
    }

    firstUpdated() {
        this.dataset.length = 10;
        this.dataset.height = 10; 
        this.dataset.mode = "realtime";
       this.dispatchEvent(new CustomEvent('canplay', {
        bubbles: true,
        composed: true,
       }))
    }

    renderSquare(square) {
        return h('tb-square', {id: square.id, 'data-power': square.power, 'data-grow': square.grow, 'data-left': square.left, 'data-right': square.right, 'data-top': square.top, 'data-bottom': square.bottom, 'data-attack': square.attack, 'data-defense': square.defense}, String(square.power))
    }

    render() {
        console.log('render');
        return this.squares.map((square) => this.renderSquare(square));
    }

}

GameElement.realtime = 'realtime';

SquareElement.register('tb-square');

